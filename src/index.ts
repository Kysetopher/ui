export { cn } from "./lib/cn";
export { AnimatedIcon, Icon, type AnimatedIconProps, type IconProps } from "./primitives/display/icon";
export { TASK_STATUSES, TaskStatusIcon, canToggle, isBuildActive, taskStatusLabel, type TaskStatus, type TaskStatusIconProps } from "./primitives/display/task-status";
export { animatedIconNames, iconNames, type AnimatedIconName, type IconName } from "./lib/icons";
export { Button, type ButtonProps, type ButtonVariant, type ButtonSize } from "./primitives/action/button";
export { buttonClass } from "./primitives/action/button-class";
export { SubmitButton, type SubmitButtonProps } from "./primitives/action/submit-button";
export { NavItem, type NavItemProps } from "./primitives/navigation/nav-item";
export { Input, type InputProps } from "./primitives/form/input";
export { Badge, type BadgeProps, type BadgeSize, type BadgeTone } from "./primitives/display/badge";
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
export { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, SortHeader, SortIndicator, type SortDirection, type SortHeaderProps } from "./primitives/display/table";
export { tableCellClass, tableHeadClass, tableRowClass } from "./primitives/display/table-class";
export { useRowSelection } from "./lib/selection";
export { REF_MIME, dragRefProps, hasDragRefs, parseRefs, readDragRefs, refText, registerRefKind, setDragRefs, type DragRef, type DragRefSource } from "./lib/drag-ref";
export { useRefDrop, type RefDropOptions } from "./lib/use-ref-drop";
export { splitRefs } from "./lib/drag-ref";
export { buildFromJob, defineKind, kindOf, refData, type BuildJob, type FileRef, type KindDef, type KindViewProps, type MediaRef, type ServiceRef, type SysbuildJobRecord } from "./refs/kinds";
export { refDataFromRecord, refResolver, type RefLookup } from "./refs/lookup";
export { RefButton, RefChip, RefProvider, RefHover, RefRow, RefText, useRefData, useRefOpen, type RefButtonProps, type RefChipProps, type RefHoverProps } from "./refs/ref-chip";
export { changelogAgo, changelogLatest, changelogRef, type ChangelogData, type ChangelogEntry } from "./primitives/display/changelog-data";
export { githubLicenseUrl, githubPushedText, githubRef, githubRepoFromApi, githubUrl, type GithubRepoData } from "./primitives/display/github-data";
export { ModelChip, ModelRow, UsageRing, shortTime, windowText, type ModelChipProps } from "./primitives/display/model-chip";
export { modelFromCloud, modelFromSurface, modelFullest, modelLabel, modelRef, modelWhere, type CloudModelRecord, type ModelData, type ModelWindow, type UsageSurfaceRecord } from "./primitives/display/model-data";
export { repoLastText, repoRef, repoStateText, repoTone, type RepoCommit, type RepoData } from "./primitives/display/repo-data";
export { windowPlaceText, windowRef, windowTitleText, type WindowData } from "./primitives/display/window-data";
export { jobRef, jobRemoteText, jobStatusText, jobTone, jobWaiting, jobWhenText, type JobData } from "./primitives/display/job-data";
export { videoContents, videoFormat, videoRef, videoRenderText, videoRenderTone, type VideoData, type VideoRender } from "./primitives/display/video-data";
export { messageRef, messageWaiting, type MessageData, type MessageState } from "./primitives/display/message-data";
export { sessionFromLive, sessionFromRun, sessionLabel, sessionRef, sessionWhere, type LiveSessionRecord, type SessionData } from "./primitives/display/session-data";
export { selectByClick, type ClickModifiers, type ClickSelection } from "./lib/select-by-click";
export { ScrollArea, type ScrollAreaHandle } from "./primitives/scroll/scroll-area";
export { Slider, RangeSlider, type SliderProps, type RangeSliderProps } from "./primitives/form/slider";
export { SettingRow, type SettingRowProps } from "./primitives/form/setting-row";
export { StatusDot, type StatusDotTone } from "./primitives/display/status-dot";
export { Sidebar, SidebarFooter, SidebarGroup, SidebarHeader, SidebarSearch, SidebarSection, type SidebarSearchProps, type SidebarGroupProps, type SidebarProps, type SidebarSectionProps } from "./layout/sidebar";
export { AppShell, type AppShellProps } from "./layout/app-shell";
export { ButtonGroup, ButtonGroupText } from "./primitives/action/button-group";

// input bars + search
export { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput, InputGroupText, InputGroupTextarea } from "./primitives/form/input-group";
export { PasswordInput, type PasswordInputProps } from "./primitives/form/password-input";
export { TagInput, type TagInputProps } from "./primitives/form/tag-input";
export { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator, CommandShortcut, type CommandDialogProps } from "./primitives/overlay/command";

// widgets: auth (no backend; the app supplies onSubmit)
export { AuthForm, type AuthFormProps, type AuthMode, type AuthValues } from "./widgets/auth/auth-form";
export { NewPasswordField, type NewPasswordFieldProps } from "./widgets/auth/password-rules";
export { DEFAULT_PASSWORD_RULES, passwordMeetsRules, type PasswordRule } from "./widgets/auth/password-check";

export { ResizeHandle, type ResizeHandleProps } from "./primitives/scroll/resize-handle";
export { PageHeader, SectionCard } from "./layout/sections";

// layout
export { ResizableSidebar, type ResizableSidebarProps } from "./layout/resizable-sidebar";
export { AppHeader, Page, type AppHeaderProps, type PageProps } from "./layout/page";
export { SearchField, type SearchFieldProps } from "./primitives/form/search-field";
export { Collapsible, type CollapsibleProps } from "./primitives/navigation/collapsible";
export { Tree, type TreeNode, type TreeProps } from "./primitives/navigation/tree";
export { PathBar, type PathBarProps, type PathBarStatus, type PathSuggestion } from "./widgets/inputs/path-bar";
export { NavHeader, useNavHistory, type NavHeaderProps } from "./layout/nav-header";
export { DialogBody } from "./primitives/overlay/dialog";

// inputs
export { PhoneInput, type PhoneInputProps } from "./widgets/inputs/phone-input";
export { flagEmoji } from "./widgets/inputs/phone-countries";
export { PHONE_COUNTRIES, findPhoneCountryByDial, getDefaultPhoneCountry, type PhoneCountry } from "./widgets/inputs/phone-countries";
export { TagSelect, type TagSelectOption, type TagSelectProps } from "./widgets/inputs/tag-select";
export { RadioGroup, RadioGroupItem, RadioCard } from "./primitives/form/radio-group";
export { CopyableCell, type CopyableCellProps } from "./widgets/cards/copyable-cell";
export { ColorPicker, type ColorOption, type ColorPickerProps } from "./widgets/inputs/color-picker";
export { swatchStyle } from "./widgets/inputs/swatch";
export { FieldPicker, type FieldOption, type FieldTab, type FieldPickerProps } from "./widgets/inputs/field-picker";
export { SlideSelector, type SlideSelectorItem, type SlideSelectorProps } from "./widgets/inputs/slide-selector";

// display
export { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "./primitives/navigation/accordion";
export { HoverCard, HoverCardContent, HoverCardLink, HoverCardTrigger } from "./primitives/overlay/hover-card";
export { ProgressBar, type ProgressBarProps } from "./primitives/display/progress-bar";
export { ProgressRing, type ProgressRingProps, type ProgressRingSegment } from "./primitives/display/progress-ring";
export { PRIORITY_TIERS, PriorityBadge, PriorityMark, priorityText, priorityTier, type PriorityBadgeProps, type PriorityMarkProps, type PriorityTier } from "./primitives/display/priority";
export { EventDateTile, EventItem, type EventDateTileProps, type EventItemProps } from "./primitives/display/event-item";
export { eventDate, eventDayKey, eventDayText, eventRef, eventWhen, reminderText, type EventItemData } from "./primitives/display/event-data";
export { TaskItem, TaskStatusButton, TaskTree, TaskWho, type TaskItemProps, type TaskStatusButtonProps, type TaskTreeProps, type TaskWhoProps } from "./primitives/display/task-item";
export { BUILD_STEPS, TASK_RUN_BAND, buildFraction, buildStepOf, elapsedText, isRunLive, isTaskLive, modelName, taskDueText, taskRef, taskRunText, taskRollup, taskStatusOf, type TaskActivity, type TaskItemData, type TaskRun } from "./primitives/display/task-data";
export { TaskAgentChip, TaskBuildBar, TaskBuildSteps, TaskRunPanel, type TaskAgentChipProps, type TaskRunPanelProps } from "./primitives/display/task-run";
export { Outline, OutlineIcon, OutlineItem, OutlineList, type OutlineEntry, type OutlineItemProps, type OutlineListProps, type OutlineProps } from "./primitives/display/outline";
export { ReferenceCard, ReferenceChip, type ReferenceChipProps, type ReferenceTag, type ReferenceMap, type ReferenceRecord, type ReferenceSection } from "./widgets/cards/reference-chip";
export { CommitChip, commitRef, commitReference, type CommitInfo } from "./widgets/cards/commit-chip";
export { VersionChip, versionReference, generationChanges, generationVersion, type BuildVersion, type GenerationRecord } from "./widgets/cards/version-chip";
export { ScrollableCard, type ScrollableCardProps } from "./widgets/cards/scrollable-card";
export { SearchCard, type SearchCardProps } from "./widgets/cards/search-card";
export { Stat, type StatProps } from "./primitives/display/stat";
export { ScoreMeter, type ScoreMeterProps } from "./primitives/display/score-meter";
export { EmptyState, type EmptyStateProps } from "./primitives/display/empty-state";
export { Choice, type ChoiceProps } from "./primitives/form/choice";
export { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "./primitives/overlay/sheet";
export { StepFlow, useStepFlow, type Step, type StepFlowApi, type StepFlowProps } from "./primitives/form/step-flow";
export { ContextMenu, type ContextMenuProps } from "./primitives/overlay/context-menu";
export { NavigationMenu, NavigationMenuContent, NavigationMenuItem, NavigationMenuLink, NavigationMenuList, NavigationMenuTrigger, type NavigationMenuProps } from "./primitives/navigation/navigation-menu";
export { navigationMenuTriggerClass } from "./primitives/navigation/navigation-menu-class";
export { BannerHeader, type BannerHeaderProps } from "./primitives/display/banner-header";
export { IconListItem, type IconListItemProps } from "./primitives/display/icon-list-item";
export { SocialLink, SocialLinks, type SocialLinkItem, type SocialLinkProps } from "./primitives/display/social-link";
export { YouTubeEmbed, type YouTubeEmbedProps } from "./primitives/display/youtube-embed";
export { LogoLinkCard, type LogoLinkCardProps } from "./widgets/cards/logo-link-card";

// App map: views, surfaces and tools describe themselves (scripts/ui-map-app.mjs compiles them; ~/system/docs/system-map.md)
export { defineHelp, defineTool, type HelpEntry, type HelpId, type HelpKind, type ToolDeclaration, type ToolTier, type ToolTouch } from "./help/define";
export { useControl } from "./registry/use-control";
export { registerControl, unregisterControl, snapshotControls, subscribeControls, actControl, type ControlSpec, type ControlSnapshot, type ControlState, type SnapshotOptions, type ActResult } from "./registry/registry";
export { connectControls } from "./registry/bridge";
