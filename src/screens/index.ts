// @chris/ui/screens: full-screen pages outside any app window (the login screen, first-run onboarding). Theme tokens
// only, no network, no backend: the host (a greetd greeter, the setup runner) owns the conversation.
//
//   <ScreenShell background logo footerStart={<Clock />} footerEnd={<PowerActions … />}>
//     <PromptFlow prompt onRespond …/>          a sign-in driven by prompts (greetd / PAM): secret, visible, info, error
//     <OnboardingFlow steps onFinish …/>        a short guided path: progress, Back / Skip / Next
//   </ScreenShell>
export { ScreenShell, type ScreenShellProps } from "./screen-shell";
export { PromptFlow, type Prompt, type PromptFlowProps } from "./prompt-flow";
export { OnboardingFlow, type OnboardingStep, type OnboardingFlowProps } from "./onboarding-flow";
export { PowerActions, type PowerAction, type PowerActionsProps } from "./power-actions";
export { Clock, type ClockProps } from "./clock";
