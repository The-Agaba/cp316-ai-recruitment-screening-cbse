import { useEffect, useMemo, useRef, useState } from 'react';
import { Form } from 'react-bootstrap';
import { ChevronDown } from 'lucide-react';
import type { CandidateDirectoryEntry } from '../api';

interface CandidateComboboxProps {
  name: string;
  mode: 'name' | 'email';
  value: string;
  placeholder: string;
  candidates: CandidateDirectoryEntry[];
  onChangeValue: (val: string) => void;
  onSelectCandidate: (entry: CandidateDirectoryEntry) => void;
}

export default function CandidateCombobox({
  name,
  mode,
  value,
  placeholder,
  candidates,
  onChangeValue,
  onSelectCandidate,
}: CandidateComboboxProps) {
  const [open, setOpen] = useState(false);
  const [showAll, setShowAll] = useState(true);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const filtered = useMemo(() => {
    const q = value.trim().toLowerCase();
    if (showAll || !q) return candidates;
    const matches = candidates.filter(
      (c) => c.fullName.toLowerCase().includes(q) || c.email.toLowerCase().includes(q)
    );
    return matches.length > 0 ? matches : candidates;
  }, [candidates, showAll, value]);

  return (
    <div ref={wrapRef} className="candidate-combo-wrap">
      <Form.Control
        name={name}
        type={mode === 'email' ? 'email' : 'text'}
        required
        autoComplete="off"
        placeholder={placeholder}
        className="candidate-combo-input"
        value={value}
        onFocus={() => {
          setShowAll(true);
          setOpen(true);
        }}
        onChange={(e) => {
          onChangeValue(e.target.value);
          setShowAll(false);
          setOpen(true);
        }}
      />
      <button
        type="button"
        className="candidate-combo-chevron"
        tabIndex={-1}
        aria-label={mode === 'name' ? 'Browse candidates by name' : 'Browse candidates by email'}
        onClick={() => {
          setShowAll(true);
          setOpen((prev) => !prev);
        }}
      >
        <ChevronDown size={15} />
      </button>

      {open && filtered.length > 0 && (
        <div
          className="candidate-combo-menu"
          role="listbox"
          aria-label={mode === 'name' ? 'Candidate names' : 'Candidate emails'}
        >
          {filtered.map((c) => {
            const isSelected =
              c.email.toLowerCase() === value.trim().toLowerCase() ||
              c.fullName.toLowerCase() === value.trim().toLowerCase();
            return (
              <button
                key={c.email}
                type="button"
                role="option"
                aria-selected={isSelected}
                className={`candidate-combo-item ${isSelected ? 'selected' : ''}`}
                onMouseDown={(e) => {
                  e.preventDefault();
                  onSelectCandidate(c);
                  setOpen(false);
                }}
              >
                <span className="fw-semibold" style={{ fontSize: '0.82rem', lineHeight: 1.2 }}>
                  {mode === 'name' ? c.fullName : c.email}
                </span>
                <span className="text-muted text-truncate" style={{ fontSize: '0.7rem', lineHeight: 1.15 }}>
                  {mode === 'name' ? c.email : c.fullName}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
