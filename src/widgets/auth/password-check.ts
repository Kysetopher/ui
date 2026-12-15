// Password rules and the check (plain: the same rules can validate on a server).

export type PasswordRule = { label: string; test: (password: string) => boolean };

export const DEFAULT_PASSWORD_RULES: PasswordRule[] = [
  { label: "At least 8 characters", test: (p) => p.length >= 8 },
  { label: "An uppercase letter", test: (p) => /[A-Z]/.test(p) },
  { label: "A lowercase letter", test: (p) => /[a-z]/.test(p) },
  { label: "A number", test: (p) => /\d/.test(p) },
];

export const passwordMeetsRules = (password: string, rules: PasswordRule[] = DEFAULT_PASSWORD_RULES) => rules.every((r) => r.test(password));
