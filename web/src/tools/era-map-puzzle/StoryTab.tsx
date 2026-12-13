/**
 * 「故事」分頁（規格 F80～F83、F100～F102、F115）：導入、結局（兩人共用或各自）、號碼鎖與開鎖的演出（可以預覽）、
 * UV 隱形墨水（每人一則）、最直接的提示、GM 備忘。導入與結局也會放進玩家的 HTML（結局加密，號碼對了才看得到）。
 */
import { Play } from 'lucide-react';
import { type CSSProperties, useCallback, useEffect, useId, useRef, useState } from 'react';
import { Button, Dialog, Field, Notice, Section, Segmented, Select, Toggle } from '@/ui';
import {
  setAutoUnlock,
  setEffect,
  setEnding,
  setSeparateEndings,
  setStory,
  setUv,
} from './actions';
import { TextField } from './fields';
import { EFFECT_KINDS, type EffectKind, LIMITS, SIDES, type Side, sideLetter } from './model';
import { FIELD_IDS } from './puzzle';
import { playReveal, revealCss } from './reveal';
import { useDoc } from './store';
import { S } from './strings';
import { sheetColors } from './themes';

/** 開鎖演出的預覽：同玩家 HTML 的程式（reveal.ts），配這一邊的紙色 */
function EffectPreview({
  side,
  onOpenChange,
}: {
  side: Side | null;
  onOpenChange: (open: boolean) => void;
}) {
  const d = useDoc((s) => s.data);
  const host = useRef<HTMLDivElement>(null);
  const scope = `era-reveal-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const [round, setRound] = useState(0);
  const open = side !== null;
  // biome-ignore lint/correctness/useExhaustiveDependencies: round 是「再播一次」
  useEffect(() => {
    if (side === null) return;
    /* 對話框的內容掛上之後才畫 */
    const id = requestAnimationFrame(() => {
      if (!host.current) return;
      const endText = (d.story.separateEndings ? d.story.endings[side] : d.story.ending).trim();
      playReveal(host.current, {
        kind: d.story.effect,
        head: S.player.revealHead,
        body: endText || S.unlock.noEnding,
        close: S.player.close,
        onClose: () => onOpenChange(false),
      });
    });
    return () => cancelAnimationFrame(id);
  }, [side, d.story, round, onOpenChange]);
  const c = side === null ? null : sheetColors(d, side);
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={S.unlock.previewTitle}
      description={side === null ? '' : S.unlock.previewLead(sideLetter(side))}
      size="md"
      footer={<Button onClick={() => setRound((r) => r + 1)}>{S.unlock.replay}</Button>}
    >
      <style>{revealCss(`#${scope}`)}</style>
      <div
        id={scope}
        data-testid="effect-preview"
        className="min-w-0 overflow-hidden rounded-md"
        style={
          c
            ? ({
                '--ep-bg': c.bg,
                '--ep-panel': c.panel,
                '--ep-ink': c.ink,
                '--ep-line': c.line,
                '--ep-accent': c.accent,
                '--ep-muted': c.muted,
                '--ep-deep': c.deep,
              } as CSSProperties)
            : undefined
        }
      >
        <div ref={host} key={round} />
      </div>
    </Dialog>
  );
}

export function StoryTab() {
  const st = useDoc((s) => s.data.story);
  const uv = useDoc((s) => s.data.uv);
  const [preview, setPreview] = useState<Side | null>(null);
  const closePreview = useCallback((v: boolean) => {
    if (!v) setPreview(null);
  }, []);
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <p className="m-0 text-xs text-muted">{S.story.lead}</p>
      <Section title={S.story.storyTitle} persistKey="era-map-puzzle:story">
        <Field label={S.story.intro} hint={S.story.introHint}>
          <TextField
            rows={4}
            value={st.intro}
            max={LIMITS.story}
            onChange={(v) => setStory('intro', v)}
          />
        </Field>
        <Field label={S.story.endingMode}>
          <Segmented<'shared' | 'separate'>
            value={st.separateEndings ? 'separate' : 'shared'}
            onValueChange={(v) => setSeparateEndings(v === 'separate')}
            options={[
              { value: 'shared', label: S.story.endingShared },
              { value: 'separate', label: S.story.endingSeparate },
            ]}
            fullWidth
          />
        </Field>
        {st.separateEndings ? (
          SIDES.map((s) => (
            <Field key={s} label={S.story.endingFor(sideLetter(s))} id={FIELD_IDS.endingFor(s)}>
              <TextField
                rows={3}
                value={st.endings[s]}
                max={LIMITS.story}
                onChange={(v) => setEnding(s, v)}
              />
            </Field>
          ))
        ) : (
          <Field label={S.story.ending} id={FIELD_IDS.ending}>
            <TextField
              rows={3}
              value={st.ending}
              max={LIMITS.story}
              onChange={(v) => setStory('ending', v)}
            />
          </Field>
        )}
      </Section>
      <Section title={S.unlock.title} persistKey="era-map-puzzle:unlock">
        <Field label={S.unlock.auto} hint={S.unlock.autoHint}>
          <Toggle checked={st.autoUnlock} onCheckedChange={setAutoUnlock} />
        </Field>
        <Notice tone="info">{S.unlock.notSecret}</Notice>
        <Field label={S.unlock.effect} hint={S.unlock.effectHint}>
          <Select<EffectKind>
            value={st.effect}
            onValueChange={setEffect}
            options={EFFECT_KINDS.map((k) => ({
              value: k,
              label: S.effects.names[k],
              description: S.effects.desc[k],
            }))}
            data-testid="effect"
          />
        </Field>
        <div className="flex flex-wrap gap-2">
          {(st.separateEndings ? SIDES : ([0] as Side[])).map((s) => (
            <Button
              key={s}
              size="sm"
              icon={<Play />}
              onClick={() => setPreview(s)}
              data-testid={`effect-preview-${s}`}
            >
              {st.separateEndings ? S.unlock.preview(sideLetter(s)) : S.unlock.previewShared}
            </Button>
          ))}
        </div>
      </Section>
      <Section title={S.story.uvTitle} persistKey="era-map-puzzle:uv" description={S.story.uvLead}>
        {SIDES.map((s) => (
          <Field
            key={s}
            label={S.story.uvFor(sideLetter(s))}
            hint={S.story.uvHint}
            id={FIELD_IDS.uv(s)}
          >
            <TextField
              rows={2}
              value={uv[s]}
              max={LIMITS.uv}
              onChange={(v) => setUv(s, v)}
              data-testid={`uv-${s}`}
            />
          </Field>
        ))}
      </Section>
      <Section title={S.story.gmTitle} persistKey="era-map-puzzle:gm">
        <Field label={S.story.hint} hint={S.story.hintHint}>
          <TextField
            rows={2}
            value={st.hint}
            max={LIMITS.story}
            onChange={(v) => setStory('hint', v)}
          />
        </Field>
        <Field label={S.story.notes} hint={S.story.notesHint}>
          <TextField
            rows={3}
            value={st.notes}
            max={LIMITS.story}
            onChange={(v) => setStory('notes', v)}
          />
        </Field>
      </Section>
      <EffectPreview side={preview} onOpenChange={closePreview} />
    </div>
  );
}
