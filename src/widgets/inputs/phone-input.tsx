import { useMemo, useState, type ChangeEvent, type ClipboardEventHandler, type ComponentProps } from "react";
import { Button } from "../../primitives/action/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "../../primitives/overlay/command";
import { cn } from "../../lib/cn";
import { Icon } from "../../primitives/display/icon";
import { Input } from "../../primitives/form/input";
import { Popover, PopoverContent, PopoverTrigger } from "../../primitives/overlay/popover";
import { PHONE_COUNTRIES, findPhoneCountryByDial, getDefaultPhoneCountry, type PhoneCountry } from "./phone-countries";

export type PhoneInputProps = Omit<ComponentProps<"input">, "value" | "onChange" | "type" | "defaultValue"> & {
  /** E.164-like value, e.g. "+14155552671". */
  value?: string;
  onValueChange?: (next: string) => void;
  /** Country preselected while the value is empty (ISO 3166-1 alpha-2). */
  defaultCountryIso2?: string;
  /** Restrict or reorder the country list. */
  countries?: PhoneCountry[];
  /** The outer wrapper; `className` styles the number field. */
  wrapperClassName?: string;
};

const onlyDigits = (s: string) => s.replace(/\D+/g, "");
// An empty field stays empty rather than becoming a bare "+<dial>"; the picked country is kept in state.
const buildValue = (country: PhoneCountry, national: string) => (onlyDigits(national) ? `+${country.dial}${onlyDigits(national)}` : "");

function splitValue(countries: PhoneCountry[], value: string | undefined, picked: PhoneCountry) {
  const digits = onlyDigits(value ?? "");
  if (!digits) return { country: picked, national: "" };
  if (digits.startsWith(picked.dial)) return { country: picked, national: digits.slice(picked.dial.length) };
  const matched = findPhoneCountryByDial(digits, countries);
  return matched ? { country: matched, national: digits.slice(matched.dial.length) } : { country: picked, national: digits };
}

/** ISO alpha-2 → flag emoji (regional indicators), so no flag assets ship. */
export const flagEmoji = (iso2: string) => iso2.toUpperCase().replace(/./g, (c) => String.fromCodePoint(127397 + c.charCodeAt(0)));

/**
 * A phone number field with a searchable country-code picker. Emits one "+<dial><national>" string.
 * Typing or pasting a full international number ("+44…", "0044…") switches the country by itself.
 */
export function PhoneInput({ value, onValueChange, defaultCountryIso2, countries: countriesProp, className, wrapperClassName, disabled, placeholder = "Phone number", ...props }: PhoneInputProps) {
  const countries = countriesProp ?? PHONE_COUNTRIES;
  const defaultCountry = useMemo(() => countries.find((c) => c.iso2 === defaultCountryIso2) ?? getDefaultPhoneCountry(countries), [countries, defaultCountryIso2]);
  const [pickedIso2, setPickedIso2] = useState(defaultCountry.iso2);
  const [open, setOpen] = useState(false);
  const picked = countries.find((c) => c.iso2 === pickedIso2) ?? defaultCountry;
  const { country, national } = splitValue(countries, value, picked);

  const emit = (next: PhoneCountry, digits: string) => {
    setPickedIso2(next.iso2);
    onValueChange?.(buildValue(next, digits));
  };

  const onType = (e: ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.trim();
    const normalized = raw.startsWith("00") ? `+${raw.slice(2)}` : raw; // "00" is "+"
    const plus = normalized.startsWith("+");
    const digits = onlyDigits(normalized);
    // Only detect a country code when the input is explicitly international or long enough to include one,
    // otherwise a national number starting with "1" would flip the country to NANP.
    if ((plus && digits.length >= 7) || (!plus && digits.length >= 11)) {
      if (digits.startsWith(country.dial) && digits.length > country.dial.length) return emit(country, digits.slice(country.dial.length));
      const matched = findPhoneCountryByDial(digits, countries);
      if (matched && matched.dial !== country.dial) return emit(matched, digits.slice(matched.dial.length));
    }
    emit(country, digits);
  };

  const onPaste: ClipboardEventHandler<HTMLInputElement> = (e) => {
    const text = e.clipboardData.getData("text").trim();
    if (!text.startsWith("+")) return;
    const digits = onlyDigits(text);
    const matched = findPhoneCountryByDial(digits, countries);
    if (!matched) return;
    e.preventDefault();
    emit(matched, digits.slice(matched.dial.length));
  };

  return (
    <div className={cn("flex w-full max-w-[400px] items-center gap-2", wrapperClassName)}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button type="button" variant="default" disabled={disabled} className="shrink-0 gap-1.5 px-2" aria-label={`Country code: ${country.name} +${country.dial}`}>
            <span aria-hidden className="text-base leading-none">{flagEmoji(country.iso2)}</span>
            <span className="text-secondary-foreground/80">+{country.dial}</span>
            <Icon name="chevron-down" className="text-muted-foreground" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[320px] p-0" align="start">
          <Command>
            <CommandInput placeholder="Search country…" />
            <CommandList>
              <CommandEmpty>No country found.</CommandEmpty>
              <CommandGroup>
                {countries.map((c) => (
                  <CommandItem key={c.iso2} value={`${c.name} ${c.iso2} +${c.dial}`} onSelect={() => { setOpen(false); emit(c, national); }}>
                    <span aria-hidden className="text-base leading-none">{flagEmoji(c.iso2)}</span>
                    <span className="flex-1 truncate">{c.name}</span>
                    <span className="text-xs text-muted-foreground">+{c.dial}</span>
                    {c.iso2 === country.iso2 && <Icon name="check" />}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      <Input
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        disabled={disabled}
        placeholder={placeholder}
        value={national}
        onChange={onType}
        onPaste={onPaste}
        className={cn("flex-1", className)}
        {...props}
      />
    </div>
  );
}
