import { mobileAgent } from '@baze/core';
import chalk from 'chalk';
import * as fs from 'fs';
import { Box, Text, useInput, useStdout } from 'ink';
import { homedir } from 'os';
import { join } from 'path';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import pkg from '../../package.json';

type Message = {
  role: 'user' | 'assistant' | 'system';
  text: string;
};

type AgentDisplay = {
  provider: string;
  model: string;
};

function loadAgentDisplay(): AgentDisplay | null {
  try {
    const alt = join(homedir(), '.baze', 'config.json');
    const primary = join(homedir(), '.automob', 'config.json');
    const configPath = fs.existsSync(alt) ? alt : primary;
    if (!fs.existsSync(configPath)) return null;
    const data = JSON.parse(fs.readFileSync(configPath, 'utf-8')) as any;
    return { provider: String(data?.ai?.provider ?? ''), model: String(data?.ai?.model ?? '') };
  } catch {
    return null;
  }
}

function saveAgentDisplay(next: AgentDisplay) {
  try {
    const baseDir = join(homedir(), '.baze');
    const configPath = join(baseDir, 'config.json');
    const existing = fs.existsSync(configPath) ? JSON.parse(fs.readFileSync(configPath, 'utf-8')) as any : {};
    const data = { ...existing, ai: { ...(existing?.ai ?? {}), provider: next.provider, model: next.model } };
    fs.mkdirSync(baseDir, { recursive: true });
    fs.writeFileSync(configPath, JSON.stringify(data, null, 2));
  } catch {
    // swallow
  }
}

function Center({ children }: { children: React.ReactNode }) {
  const { stdout } = useStdout();
  const width = stdout?.columns ?? 80;
  return (
    <Box width={width} justifyContent="center">
      {children}
    </Box>
  );
}

function Title() {
  // Minimal ASCII-esque title to echo the reference style
    const lines = [
        '██████   █████  ███████ ███████',
        '██   ██ ██   ██    ███  ██     ',
        '██████  ███████   ███   █████  ',
        '██   ██ ██   ██  ███    ██     ',
        '██████  ██   ██ ███████ ███████'
    ];
  return (
    <Box flexDirection="column" marginBottom={1}>
      {lines.map((l, i) => (
        <Center key={i}><Text color="cyan">{chalk.bold(l)}</Text></Center>
      ))}
      <Center><Text color="white">{chalk.bold('BAZE')}</Text></Center>
    </Box>
  );
}

function Shortcuts() {
  const entries = [
    ['/new', 'new session', 'ctrl+x n'],
    ['/help', 'show help', 'ctrl+x h'],
    ['/device', 'device status', 'ctrl+x d'],
    ['/models', 'list models', 'ctrl+x m'],
  ];
  return (
    <Box flexDirection="column" marginTop={1}>
      {entries.map(([cmd, desc, key]) => (
        <Center key={cmd}>
          <Text>
            <Text color="yellow">{cmd.padEnd(8)}</Text>
            <Text> {desc.padEnd(16)} </Text>
            <Text color="gray">{key}</Text>
          </Text>
        </Center>
      ))}
    </Box>
  );
}

function BottomBar({ rightLabel }: { rightLabel: string }) {
  const { stdout } = useStdout();
  const width = stdout?.columns ?? 80;
  const cwd = process.cwd();
  const left = `baze v${(pkg as any).version}`;
  const spacerLen = Math.max(1, width - left.length - cwd.length - rightLabel.length - 6);
  const spacer = ' '.repeat(spacerLen);
  return (
    <Box>
      <Text>
        <Text color="gray">{left} </Text>
        <Text color="gray">{cwd}</Text>
        <Text>{spacer}</Text>
        <Text color="cyan">{rightLabel}</Text>
      </Text>
    </Box>
  );
}

function InputBar({ value, isBusy, model }: { value: string; isBusy: boolean; model: string }) {
  return (
    <Box flexDirection="column">
      <Box borderStyle="round" borderColor="gray" paddingX={1}>
        <Text>
          <Text color="yellow">&gt; </Text>
          <Text>{isBusy ? chalk.gray(value) : value}</Text>
        </Text>
      </Box>
      <Box justifyContent="space-between">
        <Text color="gray">enter send</Text>
        <Text color="gray">{model}</Text>
      </Box>
    </Box>
  );
}

type SlashItem = { command: string; description: string };

const SLASH_ITEMS: SlashItem[] = [
  { command: '/new', description: 'new session' },
  { command: '/help', description: 'show help' },
  { command: '/models', description: 'list models' },
];

function SlashMenu({
  query,
  selectedIndex,
  items,
}: {
  query: string;
  selectedIndex: number;
  items: SlashItem[];
}) {
  const visible = items.slice(0, 8);
  return (
    <Box flexDirection="column" borderStyle="single" borderColor="gray" paddingX={1} marginTop={1}>
      {visible.map((it, i) => (
        <Text key={it.command}>
          <Text color="yellow">{i === selectedIndex ? '› ' : '  '}</Text>
          <Text color={i === selectedIndex ? 'cyan' : 'white'}>{it.command.padEnd(8)}</Text>
          <Text> {it.description}</Text>
        </Text>
      ))}
    </Box>
  );
}

type ModelOption = { provider: string; id: string; label: string };

const OPENROUTER_MODELS: ModelOption[] = [
  { provider: 'openrouter', id: 'anthropic/claude-3.7-sonnet', label: 'Claude Sonnet 4' },
  { provider: 'openrouter', id: 'deepseek/deepseek-v3.1', label: 'DeepSeek-V3.1' },
  { provider: 'openrouter', id: 'mistral/medium-3.1', label: 'Mistral Medium 3.1' },
  { provider: 'openrouter', id: 'glm/glm-4.5v', label: 'GLM 4.5V' },
  { provider: 'openrouter', id: 'openai/gpt-5-nano', label: 'GPT-5 Nano' },
];

function ModelSelector({
  current,
  selectedIndex,
  filter,
}: {
  current: AgentDisplay | null;
  selectedIndex: number;
  filter: string;
}) {
  const recent: ModelOption[] = current ? [{ provider: current.provider, id: current.model, label: current.model }] : [];
  const filtered = OPENROUTER_MODELS.filter((m) => m.label.toLowerCase().includes(filter.toLowerCase()) || m.id.toLowerCase().includes(filter.toLowerCase()));
  return (
    <Box flexDirection="column" borderStyle="round" borderColor="gray" paddingX={1} paddingY={1}>
      <Text>Select Model</Text>
      {recent.length > 0 && (
        <>
          <Box marginTop={1}><Text color="gray">Recent</Text></Box>
          {recent.map((m, i) => (
            <Text key={`recent-${i}`}>
              <Text color={selectedIndex === i ? 'yellow' : 'white'}>{selectedIndex === i ? '› ' : '  '}</Text>
              <Text>{`${m.label}`}</Text>
            </Text>
          ))}
        </>
      )}
      <Box marginTop={1}><Text color="gray">OpenRouter</Text></Box>
      {filtered.map((m, i) => {
        const baseIdx = recent.length;
        const idx = baseIdx + i;
        return (
          <Text key={m.id}>
            <Text color={selectedIndex === idx ? 'yellow' : 'white'}>{selectedIndex === idx ? '› ' : '  '}</Text>
            <Text>{m.label}</Text>
          </Text>
        );
      })}
    </Box>
  );
}

export function Chat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState<string>('');
  const [isBusy, setIsBusy] = useState<boolean>(false);
  const [agentInfo, setAgentInfo] = useState<AgentDisplay | null>(null);
  const [isHelpOpen, setIsHelpOpen] = useState<boolean>(false);
  const [slashIndex, setSlashIndex] = useState<number>(0);
  const [isModelPickerOpen, setIsModelPickerOpen] = useState<boolean>(false);
  const [modelPickerIndex, setModelPickerIndex] = useState<number>(0);
  const inputRef = useRef<string>('');
  inputRef.current = input;
  const ctrlXPendingRef = useRef<boolean>(false);

  useEffect(() => {
    setAgentInfo(loadAgentDisplay());
  }, []);

  const modelLabel = useMemo(() => {
    if (!agentInfo) return '';
    const map: Record<string, string> = { openai: 'OpenAI', anthropic: 'Anthropic', openrouter: 'OpenRouter' };
    const provider = map[agentInfo.provider] ?? agentInfo.provider;
    return `${provider} ${agentInfo.model}`.trim();
  }, [agentInfo]);

  const onSubmit = useCallback(async () => {
    const trimmed = inputRef.current.trim();
    if (!trimmed || isBusy) return;

    // Handle slash commands
    if (trimmed.startsWith('/')) {
      if (trimmed === '/new') {
        setMessages([]);
        setInput('');
        setIsHelpOpen(false);
        setIsModelPickerOpen(false);
        return;
      }
      if (trimmed === '/help') {
        setIsHelpOpen(true);
        setInput('');
        return;
      }
      if (trimmed === '/models') {
        setIsModelPickerOpen(true);
        setModelPickerIndex(0);
        setInput('');
        return;
      }
    }

    const next: Message = { role: 'user', text: trimmed };
    setMessages((m: Message[]) => [...m, next]);
    setInput('');
    setIsBusy(true);

    try {
      const stream = await (mobileAgent as any).streamVNext(
        [
          ...messages.map((m: Message) => ({ role: m.role, content: m.text })),
          { role: 'user', content: trimmed },
        ],
        {}
      );

      let assistantText = '';
      for await (const delta of stream.textStream) {
        assistantText += delta;
        setMessages((m: Message[]) => {
          const base: Message[] = [...m];
          const last: Message | undefined = base[base.length - 1];
          if (last && last.role === 'assistant') {
            base[base.length - 1] = { ...last, text: assistantText };
          } else {
            base.push({ role: 'assistant', text: assistantText });
          }
          return base;
        });
      }

      if ((stream as any).toolCallStream) {
        for await (const _ of (stream as any).toolCallStream) {
          // no-op
        }
      }
      if ((stream as any).finalObjectStream) {
        for await (const _ of (stream as any).finalObjectStream) {
          // no-op
        }
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setMessages((m: Message[]) => [...m, { role: 'system', text: chalk.red(`Error: ${message}`) }]);
    } finally {
      setIsBusy(false);
    }
  }, [messages, isBusy]);

  const filteredSlashItems = useMemo(() => {
    if (!input.startsWith('/')) return [] as SlashItem[];
    const q = input.slice(1).toLowerCase();
    const items = SLASH_ITEMS.filter((it) => it.command.slice(1).startsWith(q));
    return items.length > 0 ? items : SLASH_ITEMS;
  }, [input]);

  const executeSlashSelection = useCallback((index: number) => {
    const item = filteredSlashItems[index] ?? filteredSlashItems[0];
    if (!item) return;
    setInput(item.command);
  }, [filteredSlashItems]);

  const selectModelByIndex = useCallback((index: number) => {
    const recent = agentInfo ? [{ provider: agentInfo.provider, id: agentInfo.model, label: agentInfo.model }] : [];
    const base = [...recent, ...OPENROUTER_MODELS];
    const choice = base[index];
    if (!choice) return;
    const next: AgentDisplay = { provider: choice.provider, model: choice.id };
    saveAgentDisplay(next);
    setAgentInfo(next);
    setIsModelPickerOpen(false);
  }, [agentInfo]);

  useInput((inp, key) => {
    if (isBusy) return;

    // If model picker is open, handle navigation
    if (isModelPickerOpen) {
      if (key.escape) { setIsModelPickerOpen(false); return; }
      if (key.downArrow) { setModelPickerIndex((i) => i + 1); return; }
      if (key.upArrow) { setModelPickerIndex((i) => Math.max(0, i - 1)); return; }
      if (key.return) { selectModelByIndex(modelPickerIndex); return; }
      return;
    }

    // Help modal toggle close
    if (isHelpOpen) {
      if (key.escape || key.return) { setIsHelpOpen(false); }
      return;
    }

    // ctrl+x chords
    if (key.ctrl && inp === 'x') { ctrlXPendingRef.current = true; return; }
    if (ctrlXPendingRef.current) {
      ctrlXPendingRef.current = false;
      if (inp === 'n') { setMessages([]); setInput(''); return; }
      if (inp === 'h') { setIsHelpOpen(true); return; }
      if (inp === 'm') { setIsModelPickerOpen(true); setModelPickerIndex(0); return; }
    }

    if (key.return) {
      onSubmit();
      return;
    }
    if (key.backspace || key.delete) {
      setInput((v: string) => v.slice(0, -1));
      return;
    }
    if (key.ctrl && inp === 'n') {
      setMessages([]);
      setInput('');
      return;
    }
    if (key.ctrl && inp === 'd') {
      // lightweight: insert a prompt to check device
      setInput('check device status');
      return;
    }

    // Navigate slash menu
    if (input.startsWith('/')) {
      if (key.downArrow) { setSlashIndex((i) => Math.min(i + 1, Math.max(0, filteredSlashItems.length - 1))); return; }
      if (key.upArrow) { setSlashIndex((i) => Math.max(0, i - 1)); return; }
      if (key.tab) { executeSlashSelection(slashIndex); return; }
    }
    if (inp) setInput((v: string) => v + inp);
  });

  return (
    <Box flexDirection="column">
      {messages.length === 0 && (
        <>
          <Title />
          <Shortcuts />
          <Center>
            <Text color="magenta">Mobile automation for Android. Use natural language to operate your device.</Text>
          </Center>
          <Box height={1} />
        </>
      )}

      <Box flexDirection="column" marginBottom={1}>
        {messages.map((m: Message, i: number) => (
          <Box key={i} marginBottom={0}>
            <Text>
              <Text color={m.role === 'user' ? 'green' : m.role === 'assistant' ? 'cyan' : 'red'}>
                {m.role === 'user' ? 'You' : m.role === 'assistant' ? 'Baze' : 'System'}
              </Text>
              <Text color="gray"> · </Text>
              <Text>{m.text}</Text>
            </Text>
          </Box>
        ))}
      </Box>

      <InputBar value={input} isBusy={isBusy} model={modelLabel} />
      {input.startsWith('/') && filteredSlashItems.length > 0 && (
        <SlashMenu query={input} selectedIndex={slashIndex} items={filteredSlashItems} />
      )}
      {isHelpOpen && (
        <Box marginTop={1} borderStyle="round" borderColor="gray" paddingX={1} paddingY={1} flexDirection="column">
          <Text>/new  new session   ctrl+x n</Text>
          <Text>/help show help    ctrl+x h</Text>
          <Text>/models list models ctrl+x m</Text>
          <Box marginTop={1}><Text color="gray">press esc to close</Text></Box>
        </Box>
      )}
      {isModelPickerOpen && (
        <Box marginTop={1}><ModelSelector current={agentInfo} selectedIndex={modelPickerIndex} filter={''} /></Box>
      )}
      <Box height={1} />
      <BottomBar rightLabel={'BUILD AGENT'} />
    </Box>
  );
}


