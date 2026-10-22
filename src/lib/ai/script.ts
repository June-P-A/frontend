export type ScriptStep =
  | { kind: "reasoning"; text: string }
  | { kind: "tool"; command: string; stdout: string; runMs: number }
  | { kind: "text"; text: string };

export type ScriptTurn = {
  user: string;
  steps: ScriptStep[];
};

export const FALLBACK_REPLY =
  "This demo only knows the scripted turns. Press reset to start over.";

export const SCRIPT: ScriptTurn[] = [
  {
    user: "Add a dark mode toggle to the settings page.",
    steps: [
      {
        kind: "reasoning",
        text: "I need to know how themes are set up before I add a toggle. If next-themes is already in the layout, the toggle only has to call setTheme.",
      },
      {
        kind: "tool",
        command: "rg -l ThemeProvider app",
        stdout: "app/layout.tsx",
        runMs: 800,
      },
      {
        kind: "text",
        text: `next-themes is already set up in \`app/layout.tsx\`, so the toggle only has to call \`setTheme\`.

**Changes**

- Added \`components/mode-toggle.tsx\` with a Light and Dark option.
- Put \`<ModeToggle />\` next to the Appearance heading in \`app/settings/page.tsx\`.

\`\`\`tsx
const { setTheme } = useTheme()
\`\`\`
`,
      },
    ],
  },
  {
    user: "Make it follow the system setting by default.",
    steps: [
      {
        kind: "reasoning",
        text: "The default theme lives on the ThemeProvider. I should check what it is set to now.",
      },
      {
        kind: "tool",
        command: "rg -n defaultTheme app/layout.tsx",
        stdout: '12:  <ThemeProvider attribute="class" defaultTheme="light">',
        runMs: 800,
      },
      {
        kind: "text",
        text: `It was set to \`light\`. I updated the \`ThemeProvider\` in \`app/layout.tsx\`:

\`\`\`tsx
<ThemeProvider attribute="class" defaultTheme="system" enableSystem>
\`\`\`

New visitors now get the theme from their OS. The toggle also has a **System** option, so anyone who picked Light or Dark can switch back.
`,
      },
    ],
  },
  {
    user: "Run the build before I ship it.",
    steps: [
      {
        kind: "tool",
        command: "pnpm build",
        stdout:
          "▲ Next.js 16.0.0\n\n✓ Compiled successfully in 4.2s\n✓ Linting and checking validity of types\n✓ Generating static pages (12/12)",
        runMs: 1600,
      },
      {
        kind: "text",
        text: `The build passes, so it is ready to ship.

- Compiled in **4.2s**.
- No lint or type errors.
- Generated all **12** static pages.
`,
      },
    ],
  },
];
