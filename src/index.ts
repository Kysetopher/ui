export { cn } from "./lib/cn";
export { Icon, type IconProps } from "./primitives/display/icon";
export { iconNames, type IconName } from "./lib/icons";
export { Button, buttonClass, type ButtonProps, type ButtonVariant, type ButtonSize } from "./primitives/action/button";
export { NavItem, type NavItemProps } from "./primitives/navigation/nav-item";
export { Input, type InputProps } from "./primitives/form/input";
export { Badge, type BadgeProps, type BadgeTone } from "./primitives/display/badge";
export { Separator } from "./primitives/display/separator";
export { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "./primitives/display/card";
export { Checkbox, type CheckboxProps } from "./primitives/form/checkbox";
export { Switch, type SwitchProps } from "./primitives/form/switch";
export { Segmented, type SegmentedProps } from "./primitives/action/segmented";
export { Tooltip, TooltipProvider, type TooltipProps } from "./primitives/overlay/tooltip";
export { Tabs, TabsList, TabsTrigger, TabsContent } from "./primitives/navigation/tabs";
export { Select, SelectContent, SelectField, SelectGroup, SelectItem, SelectLabel, SelectSeparator, SelectTrigger, SelectValue, type SelectFieldProps } from "./primitives/form/select";
export { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger, type DialogContentProps } from "./primitives/overlay/dialog";
export { ToastCard, ToastProvider, ToastViewport, useToast, type ToastCardProps, type ToastTone, type ToastOptions, type ToastPosition } from "./primitives/overlay/toast";
export { Menu, PointMenu, type MenuItem } from "./primitives/overlay/menu";
export { Popover, PopoverAnchor, PopoverClose, PopoverContent, PopoverTrigger } from "./primitives/overlay/popover";
export { Textarea, type TextareaProps } from "./primitives/form/textarea";
export { Label, type LabelProps } from "./primitives/form/label";
export { Kbd } from "./primitives/display/kbd";
export { Spinner } from "./primitives/display/spinner";
export { Skeleton } from "./primitives/display/skeleton";
export { confirm, prompt, DialogHost, type ConfirmOptions, type PromptOptions } from "./primitives/overlay/confirm";
export { Field, type FieldProps } from "./primitives/form/field";
export { Breadcrumb, type BreadcrumbItem, type BreadcrumbProps } from "./primitives/navigation/breadcrumb";
export { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, SortHeader, SortIndicator, tableCellClass, tableHeadClass, tableRowClass, type SortDirection, type SortHeaderProps } from "./primitives/display/table";
export { selectByClick, useRowSelection, type ClickModifiers, type ClickSelection } from "./lib/selection";
export { ScrollArea, type ScrollAreaHandle } from "./primitives/scroll/scroll-area";
export { Slider, RangeSlider, type SliderProps, type RangeSliderProps } from "./primitives/form/slider";
export { SettingRow, type SettingRowProps } from "./primitives/form/setting-row";
export { StatusDot, type StatusDotTone } from "./primitives/display/status-dot";
export { Sidebar, SidebarFooter, SidebarGroup, SidebarHeader, SidebarSearch, SidebarSection, type SidebarSearchProps, type SidebarGroupProps, type SidebarProps, type SidebarSectionProps } from "./layout/sidebar";
export { AppShell, type AppShellProps } from "./layout/app-shell";
export { ButtonGroup, ButtonGroupText } from "./primitives/action/button-group";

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
export { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput, InputGroupText, InputGroupTextarea } from "./primitives/form/input-group";
export { PasswordInput, type PasswordInputProps } from "./primitives/form/password-input";
export { TagInput, type TagInputProps } from "./primitives/form/tag-input";
export { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator, CommandShortcut, type CommandDialogProps } from "./primitives/overlay/command";

// widgets: auth (no backend; the app supplies onSubmit)
export { AuthForm, type AuthFormProps, type AuthMode, type AuthValues } from "./widgets/auth/auth-form";
export { NewPasswordField, DEFAULT_PASSWORD_RULES, passwordMeetsRules, type NewPasswordFieldProps, type PasswordRule } from "./widgets/auth/password-rules";

export { ResizeHandle, type ResizeHandleProps } from "./primitives/scroll/resize-handle";
export { PageHeader, SectionCard } from "./layout/sections";
export { Markdown, type MarkdownProps } from "./widgets/markdown/markdown";

// layout
export { ResizableSidebar, type ResizableSidebarProps } from "./layout/resizable-sidebar";
export { AppHeader, Page, type AppHeaderProps, type PageProps } from "./layout/page";
export { SearchField, type SearchFieldProps } from "./primitives/form/search-field";
export { Collapsible, type CollapsibleProps } from "./primitives/navigation/collapsible";
export { Tag, type TagProps } from "./primitives/display/tag";
export { Tree, type TreeNode, type TreeProps } from "./primitives/navigation/tree";
export { PathBar, type PathBarProps, type PathBarStatus, type PathSuggestion } from "./widgets/inputs/path-bar";
export { NavHeader, useNavHistory, type NavHeaderProps } from "./layout/nav-header";
export { DialogBody } from "./primitives/overlay/dialog";

// inputs
export { PhoneInput, flagEmoji, type PhoneInputProps } from "./widgets/inputs/phone-input";
export { PHONE_COUNTRIES, findPhoneCountryByDial, getDefaultPhoneCountry, type PhoneCountry } from "./widgets/inputs/phone-countries";
export { TagSelect, type TagSelectOption, type TagSelectProps } from "./widgets/inputs/tag-select";
export { RadioGroup, RadioGroupItem, RadioCard } from "./primitives/form/radio-group";
export { CopyableCell, type CopyableCellProps } from "./widgets/cards/copyable-cell";
export { ColorPicker, swatchStyle, type ColorOption, type ColorPickerProps } from "./widgets/inputs/color-picker";
export { FieldPicker, type FieldOption, type FieldTab, type FieldPickerProps } from "./widgets/inputs/field-picker";
export { SlideSelector, type SlideSelectorItem, type SlideSelectorProps } from "./widgets/inputs/slide-selector";
export { DateTimePicker, type DateTimePickerProps } from "./widgets/calendar/date-time-picker";
export { YearPicker, type YearPickerProps } from "./widgets/calendar/year-picker";

// display
export { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "./primitives/navigation/accordion";
export { HoverCard, HoverCardContent, HoverCardLink, HoverCardTrigger } from "./primitives/overlay/hover-card";
export { ProgressBar, type ProgressBarProps } from "./primitives/display/progress-bar";
export { ReferenceCard, ReferenceChip, type ReferenceChipProps, type ReferenceMap, type ReferenceRecord, type ReferenceSection } from "./widgets/cards/reference-chip";
export { ScrollableCard, type ScrollableCardProps } from "./widgets/cards/scrollable-card";
export { SearchCard, type SearchCardProps } from "./widgets/cards/search-card";
export { Stat, type StatProps } from "./primitives/display/stat";
export { ScoreMeter, type ScoreMeterProps } from "./primitives/display/score-meter";
export { EmptyState, type EmptyStateProps } from "./primitives/display/empty-state";
export { Choice, type ChoiceProps } from "./primitives/form/choice";
export { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "./primitives/overlay/sheet";
export { StepFlow, useStepFlow, type Step, type StepFlowApi, type StepFlowProps } from "./primitives/form/step-flow";
export { ContextMenu, type ContextMenuProps } from "./primitives/overlay/context-menu";
export { NavigationMenu, NavigationMenuContent, NavigationMenuItem, NavigationMenuLink, NavigationMenuList, NavigationMenuTrigger, navigationMenuTriggerClass, type NavigationMenuProps } from "./primitives/navigation/navigation-menu";
export { BannerHeader, type BannerHeaderProps } from "./primitives/display/banner-header";
export { IconListItem, type IconListItemProps } from "./primitives/display/icon-list-item";
export { SocialLink, SocialLinks, type SocialLinkItem, type SocialLinkProps } from "./primitives/display/social-link";
export { YouTubeEmbed, type YouTubeEmbedProps } from "./primitives/display/youtube-embed";
export { LogoLinkCard, type LogoLinkCardProps } from "./widgets/cards/logo-link-card";
