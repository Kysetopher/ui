// @chris/ui/chat: chat log, messages, composer, suggestions, choices, diff review and plan card (no backend; the app supplies messages and onSend).
export { ChatComposer, ChatChoices, ChatError, ChatLog, ChatMessage, ChatSuggestions, ChatThinking, type ChatChoice, type ChatChoicesProps, type ChatComposerProps, type ChatLogProps, type ChatMessageProps, type ChatSuggestionsProps } from "./widgets/chat/chat";
export { DiffReview, DiffView, diffLines, type DiffDecision, type DiffReviewFile, type DiffReviewProps, type DiffViewProps } from "./widgets/chat/diff";
export { PlanCard, type PlanCardProps, type PlanStep, type PlanStepStatus } from "./widgets/chat/task-plan";
