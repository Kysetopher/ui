export { cn } from "./cn";
export { Icon, type IconProps } from "./icon";
export { iconNames, type IconName } from "./icons";
export { Button, buttonClass, type ButtonProps, type ButtonVariant, type ButtonSize } from "./button";
export { NavItem, type NavItemProps } from "./nav-item";
export { Input, type InputProps } from "./input";
export { Badge, type BadgeProps, type BadgeTone } from "./badge";
export { Separator } from "./separator";
export { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "./card";
export { Checkbox, type CheckboxProps } from "./checkbox";
export { Switch, type SwitchProps } from "./switch";
export { Segmented, type SegmentedProps } from "./segmented";
export { Tooltip, TooltipProvider, type TooltipProps } from "./tooltip";
export { Tabs, TabsList, TabsTrigger, TabsContent } from "./tabs";
export { Select, SelectContent, SelectField, SelectGroup, SelectItem, SelectLabel, SelectSeparator, SelectTrigger, SelectValue, type SelectFieldProps } from "./select";
export { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger, type DialogContentProps } from "./dialog";
export { ToastCard, ToastProvider, ToastViewport, useToast, type ToastCardProps, type ToastTone } from "./toast";
export { Menu, PointMenu, type MenuItem } from "./menu";
export { Popover, PopoverAnchor, PopoverClose, PopoverContent, PopoverTrigger } from "./popover";
export { Textarea, type TextareaProps } from "./textarea";
export { Label, type LabelProps } from "./label";
export { Kbd } from "./kbd";
export { Spinner } from "./spinner";
export { Skeleton } from "./skeleton";
export { confirm, prompt, DialogHost, type ConfirmOptions, type PromptOptions } from "./confirm";
export { Field, type FieldProps } from "./field";
export { Breadcrumb, type BreadcrumbItem, type BreadcrumbProps } from "./breadcrumb";
export { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, SortHeader, SortIndicator, tableCellClass, tableHeadClass, tableRowClass, type SortDirection, type SortHeaderProps } from "./table";
export { selectByClick, useRowSelection, type ClickModifiers, type ClickSelection } from "./selection";
export { ScrollArea, type ScrollAreaHandle } from "./scroll-area";
export { Slider, RangeSlider, type SliderProps, type RangeSliderProps } from "./slider";
export { SettingRow, type SettingRowProps } from "./setting-row";
export { StatusDot, type StatusDotTone } from "./status-dot";
export { Sidebar, SidebarFooter, SidebarGroup, SidebarHeader, SidebarSearch, SidebarSection, type SidebarSearchProps, type SidebarGroupProps, type SidebarProps, type SidebarSectionProps } from "./layout/sidebar";
export { AppShell, type AppShellProps } from "./layout/app-shell";
export { ButtonGroup, ButtonGroupText } from "./button-group";

// widgets: calendar (needs date-fns)
export { Calendar, DatePicker, DateRangePicker, type CalendarProps, type DatePickerProps, type DateRangePickerProps, type DateRange } from "./widgets/calendar/date-picker";
export { CalendarView, type CalendarViewProps } from "./widgets/calendar/calendar-view";
export { MonthCalendar, type MonthCalendarProps } from "./widgets/calendar/month-calendar";
export { WeekCalendar, type WeekCalendarProps } from "./widgets/calendar/week-calendar";
export { DayCalendar, type DayCalendarProps } from "./widgets/calendar/day-calendar";
export { WeekView, type WeekViewProps } from "./widgets/calendar/week-view";
export { DayView, type DayViewProps } from "./widgets/calendar/day-view";
export { TimeGrid, type TimeGridProps } from "./widgets/calendar/time-grid";
export { EventCard, type EventCardProps } from "./widgets/calendar/event-card";
export { UpcomingSidebar, type UpcomingSidebarProps } from "./widgets/calendar/upcoming-sidebar";
export { CalendarLinkProvider } from "./widgets/calendar/link-context";
export * from "./widgets/calendar/types";
export { DEFAULT_CALENDAR_LABELS, dayKey, getCategoryColorClass, getEventColorClasses, formatEventWhen, formatTime, formatTimeRange } from "./widgets/calendar/utils";

// input bars + search
export { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput, InputGroupText, InputGroupTextarea } from "./input-group";
export { PasswordInput, type PasswordInputProps } from "./password-input";
export { TagInput, type TagInputProps } from "./tag-input";
export { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator, CommandShortcut, type CommandDialogProps } from "./command";

// widgets: auth (no backend; the app supplies onSubmit)
export { AuthForm, type AuthFormProps, type AuthMode, type AuthValues } from "./widgets/auth/auth-form";
export { NewPasswordField, DEFAULT_PASSWORD_RULES, passwordMeetsRules, type NewPasswordFieldProps, type PasswordRule } from "./widgets/auth/password-rules";

export { ResizeHandle, type ResizeHandleProps } from "./resize-handle";
export { PageHeader, SectionCard, EmptyState } from "./page";
export { Markdown, type MarkdownProps } from "./widgets/markdown/markdown";

// layout
export { ResizableSidebar, type ResizableSidebarProps } from "./layout/resizable-sidebar";
export { AppHeader, Page, type AppHeaderProps, type PageProps } from "./layout/page";
export { SearchField, type SearchFieldProps } from "./search-field";
export { Collapsible, type CollapsibleProps } from "./collapsible";
export { Tag, type TagProps } from "./tag";
export { Tree, type TreeNode, type TreeProps } from "./tree";
export { PathBar, type PathBarProps, type PathBarStatus, type PathSuggestion } from "./path-bar";
export { NavHeader, useNavHistory, type NavHeaderProps } from "./layout/nav-header";
export { DialogBody } from "./dialog";

// inputs
export { PhoneInput, flagEmoji, type PhoneInputProps } from "./phone-input";
export { PHONE_COUNTRIES, findPhoneCountryByDial, getDefaultPhoneCountry, type PhoneCountry } from "./phone-countries";
export { TagSelect, type TagSelectOption, type TagSelectProps } from "./tag-select";
export { RadioGroup, RadioGroupItem, RadioCard } from "./radio-group";
export { CopyableCell, type CopyableCellProps } from "./copyable-cell";
export { ColorPicker, swatchStyle, type ColorOption, type ColorPickerProps } from "./color-picker";
export { FieldPicker, type FieldOption, type FieldTab, type FieldPickerProps } from "./field-picker";
export { SlideSelector, type SlideSelectorItem, type SlideSelectorProps } from "./slide-selector";
export { DateTimePicker, type DateTimePickerProps } from "./widgets/calendar/date-time-picker";
export { YearPicker, type YearPickerProps } from "./widgets/calendar/year-picker";

// display
export { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "./accordion";
export { HoverCard, HoverCardContent, HoverCardLink, HoverCardTrigger } from "./hover-card";
export { ProgressBar, type ProgressBarProps } from "./progress-bar";
export { ReferenceCard, ReferenceChip, type ReferenceChipProps, type ReferenceMap, type ReferenceRecord, type ReferenceSection } from "./reference-chip";
export { ScrollableCard, type ScrollableCardProps } from "./scrollable-card";
export { SearchCard, type SearchCardProps } from "./search-card";

// widgets: chat (no backend; the app supplies the messages and onSend)
export { ChatComposer, ChatChoices, ChatError, ChatLog, ChatMessage, ChatSuggestions, ChatThinking, type ChatChoice, type ChatChoicesProps, type ChatComposerProps, type ChatLogProps, type ChatMessageProps, type ChatSuggestionsProps } from "./widgets/chat/chat";
export { DiffReview, DiffView, diffLines, type DiffDecision, type DiffReviewFile, type DiffReviewProps, type DiffViewProps } from "./widgets/chat/diff";
export { PlanCard, type PlanCardProps, type PlanStep, type PlanStepStatus } from "./widgets/chat/plan";

// widgets: billing (display only; the app supplies the data, the payment fields and the actions)
export { PlanBadge, PlanCoin, PlanMark, type PlanBadgeProps, type PlanStyle } from "./widgets/billing/plan";
export { CreditDonut, type CreditDonutProps, type DonutSegment } from "./widgets/billing/credit-donut";
export { PricingCards, type PricingCardsProps, type PricingPlan } from "./widgets/billing/pricing-cards";
export { TopupCard, TOPUP_AMOUNTS, type TopupCardProps } from "./widgets/billing/topup-card";
export { PaymentMethodCard, PaymentMethodMini, type PaymentMethod } from "./widgets/billing/payment-method";
export { NoticePanel, type NoticePanelProps } from "./widgets/billing/notice-panel";
export { PaymentForm, type PaymentFormProps } from "./widgets/billing/payment-form";
