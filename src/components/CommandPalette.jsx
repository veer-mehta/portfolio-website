import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import './CommandPalette.css';

const COMMANDS = [
  { command: 'cd projects', type: 'nav', target: 'projects' },
  { command: 'cd skills', type: 'nav', target: 'skills' },
  { command: 'cd experience', type: 'nav', target: 'experience' },
  { command: 'cd links', type: 'nav', target: 'links-section' },
  { command: 'open resume', type: 'url', href: '/VeerMehtaResume.pdf' },
  { command: 'open github', type: 'url', href: 'https://github.com/veer-mehta' },
  { command: 'open linkedin', type: 'url', href: 'https://linkedin.com/in/viirmehta' },
  { command: 'open leetcode', type: 'url', href: 'https://leetcode.com/u/viirmehta' },
  { command: 'open itch.io', type: 'url', href: 'https://viirmehta.itch.io' },
  { command: 'reseed life', type: 'event', event: 'vm:life-reseed' },
  { command: 'help keys', type: 'print', text: 'j / k next or previous section · h / l previous or next project · gg / G top or bottom · / or ctrl+k this palette' },
  { command: 'whoareyou', type: 'print', text: 'Veer Mehta, backend software developer, Linux tinkerer, game builder.' },
  { command: 'clear', type: 'clear' },
];

const LIST_ID = 'cp-options';
const optionId = (i) => `cp-option-${i}`;

function fuzzyScore(query, target) {
  if (!query) return 1;
  let qi = 0;
  let score = 0;
  let streak = 0;
  for (let ti = 0; ti < target.length && qi < query.length; ti++) {
    if (query[qi] === target[ti]) {
      streak += 1;
      score += 1 + streak;
      qi += 1;
    } else {
      streak = 0;
    }
  }
  return qi === query.length ? score : 0;
}

export default function CommandPalette({ open, onClose }) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(0);
  const [output, setOutput] = useState('');
  const inputRef = useRef(null);
  const rootRef = useRef(null);
  const restoreRef = useRef(null);

  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setQuery('');
      setSelected(0);
      setOutput('');
    }
  }

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return COMMANDS.map((cmd) => ({ cmd, score: fuzzyScore(q, cmd.command.toLowerCase()) }))
      .filter((m) => m.score > 0)
      .sort((a, b) => b.score - a.score || a.cmd.command.localeCompare(b.cmd.command))
      .map((m) => m.cmd);
  }, [query]);

  const activeIndex = Math.min(selected, Math.max(matches.length - 1, 0));
  const active = matches[activeIndex] ?? null;

  const ghost =
    active && query && active.command.toLowerCase().startsWith(query.toLowerCase())
      ? active.command.slice(query.length)
      : '';

  useEffect(() => {
    if (!open) return;
    restoreRef.current = document.activeElement;
    const id = requestAnimationFrame(() => inputRef.current?.focus());
    return () => {
      cancelAnimationFrame(id);
      const prev = restoreRef.current;
      if (prev instanceof HTMLElement && document.contains(prev)) prev.focus();
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e) => {
      if (rootRef.current?.contains(e.target)) return;
      if (e.target.closest?.('[data-cp-trigger]')) return;
      onClose();
    };
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, [open, onClose]);

  const run = useCallback((cmd) => {
    if (!cmd) return;
    if (cmd.type === 'nav') {
      document.getElementById(cmd.target)?.scrollIntoView({ behavior: 'smooth' });
      onClose();
    } else if (cmd.type === 'url') {
      window.open(cmd.href, '_blank', 'noopener');
      onClose();
    } else if (cmd.type === 'event') {
      window.dispatchEvent(new CustomEvent(cmd.event));
      onClose();
    } else if (cmd.type === 'print') {
      setOutput(cmd.text);
    } else if (cmd.type === 'clear') {
      setOutput('');
      setQuery('');
      setSelected(0);
    }
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelected((s) => Math.min(s + 1, Math.max(matches.length - 1, 0)));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelected((s) => Math.max(s - 1, 0));
      } else if (e.key === 'Tab') {
        e.preventDefault();
        if (ghost) {
          setQuery(active.command);
        } else {
          inputRef.current?.focus();
        }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        run(active);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, active, ghost, matches.length, onClose, run]);

  if (!open) return null;

  return (
    <div className="cp" role="dialog" aria-label="Command line" ref={rootRef}>
      <div className="cp-options" role="listbox" id={LIST_ID} aria-label="Commands">
        {matches.length === 0 ? (
          <span className="cp-empty">no matches</span>
        ) : (
          matches.map((cmd, i) => (
            <button
              key={cmd.command}
              id={optionId(i)}
              type="button"
              role="option"
              tabIndex={-1}
              aria-selected={i === activeIndex}
              className={`cp-option${i === activeIndex ? ' selected' : ''}`}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => run(cmd)}
            >
              {cmd.command}
            </button>
          ))
        )}
      </div>

      <div className="cp-statusline">
        <span className="cp-prompt" aria-hidden="true">/</span>
        <div className="cp-field">
          <input
            ref={inputRef}
            className="cp-input"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelected(0);
              setOutput('');
            }}
            placeholder="type a command"
            aria-label="Command input"
            role="combobox"
            aria-expanded="true"
            aria-controls={LIST_ID}
            aria-activedescendant={active ? optionId(activeIndex) : undefined}
            aria-autocomplete="list"
            autoComplete="off"
            spellCheck={false}
          />
          {ghost && <span className="cp-ghost" aria-hidden="true">{ghost}</span>}
        </div>
        {output && (
          <span className="cp-output" aria-live="polite">
            {output}
          </span>
        )}
      </div>
    </div>
  );
}
