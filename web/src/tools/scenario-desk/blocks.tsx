/** 卡片、框、圖片在編輯器裡的樣子（Tiptap 的 NodeView） */
import { NodeViewContent, type NodeViewProps, NodeViewWrapper } from '@tiptap/react';
import { Check, ChevronDown, ChevronRight, Copy, Send, Ungroup } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button, IconButton, Select, Slider, useToast } from '@/ui';
import { channelOf, copyCard, hookOf, type Outcome, sendCard, useSending } from './actions';
import {
  CALLOUT_KINDS,
  CALLOUT_NAMES,
  CARD_KINDS,
  CARD_NAMES,
  type CalloutKind,
  type CardKind,
  type Doc,
} from './model';
import { CALLOUT_TINTS, CARD_TINTS } from './palette';
import { usePrefs } from './send';
import { assets } from './storage';
import { setSent, useDesk, useWork } from './store';
import { type CardRef, calloutAttrs, cardAttrs, speakerOf } from './text';

const NONE = '-';

/** 標題欄：平常像文字，移上去才有框 */
const titleClass =
  'h-7 min-w-24 flex-1 rounded-sm border border-transparent bg-transparent px-1.5 text-sm font-bold text-fg placeholder:font-normal placeholder:text-muted hover:border-border-strong focus:border-border-strong';

/** 拆掉外框，內容留著 */
function unwrap({ editor, getPos, node }: NodeViewProps): void {
  const pos = getPos();
  if (pos === undefined) return;
  editor.view.dispatch(editor.state.tr.replaceWith(pos, pos + node.nodeSize, node.content));
  editor.commands.focus();
}

export function useOutcome(): (o: Outcome) => void {
  const toast = useToast();
  return (o) => {
    if (!o.ok) toast({ title: o.why, tone: 'danger', replace: true });
    else
      toast({
        title: o.how === 'copy' ? '已複製，到聊天欄貼上' : '已送到 Discord',
        tone: 'success',
        duration: 1800,
        replace: true,
      });
  };
}

/** 卡片下面的一行：台詞 · 車掌 · 主要 */
export function CardMeta({ card }: { card: Pick<CardRef, 'kind' | 'speaker' | 'channel'> }) {
  const speakers = useWork((s) => s.data.speakers);
  useWork((s) => s.data.channels);
  const who = speakerOf(speakers, card.speaker);
  return (
    <span className="min-w-0 truncate text-xs text-muted">
      <span className="sd-kind font-bold">{CARD_NAMES[card.kind]}</span>
      {who ? (
        <>
          {' · '}
          <span data-tint={who.tint} className="sd-kind">
            {who.name}
          </span>
        </>
      ) : null}
      {` · ${channelOf(card)?.name ?? ''}`}
    </span>
  );
}

/** 送出的按鈕：有設定 Discord 時以送出為主，複製放旁邊 */
export function CardButtons({
  card,
  onDone,
  win,
}: {
  card: CardRef;
  onDone: (o: Outcome) => void;
  win?: () => Window;
}) {
  const hooks = usePrefs((s) => s.data.hooks);
  const sent = useDesk((s) => !!s.sent[card.id]);
  const busy = useSending((s) => !!s[card.id]);
  useWork((s) => s.data.channels);
  const hook = hookOf(card, hooks);
  const name = card.title || CARD_NAMES[card.kind];
  const copy = async () => onDone(await copyCard(card, win?.()));
  return (
    <span className="flex shrink-0 items-center gap-1">
      <IconButton
        size="sm"
        variant="ghost"
        noTooltip={!!win}
        icon={<Check />}
        label={sent ? `「${name}」改成還沒送` : `「${name}」標成送過了`}
        pressed={sent}
        onClick={() => setSent(card.id, !sent)}
      />
      {hook ? (
        <IconButton
          size="sm"
          noTooltip={!!win}
          icon={<Copy />}
          label={`複製「${name}」`}
          onClick={copy}
        />
      ) : null}
      {hook ? (
        <Button
          size="sm"
          variant="primary"
          icon={<Send />}
          loading={busy}
          aria-label={`把「${name}」送到 Discord`}
          onClick={async () => onDone(await sendCard(card))}
        >
          送出
        </Button>
      ) : (
        <Button
          size="sm"
          variant="primary"
          icon={<Copy />}
          aria-label={`複製「${name}」`}
          onClick={copy}
        >
          複製
        </Button>
      )}
    </span>
  );
}

export function CardView(props: NodeViewProps) {
  const { node, updateAttributes, deleteNode } = props;
  const host = useDesk((s) => s.host);
  const sent = useDesk((s) => !!s.sent[node.attrs.id]);
  const speakers = useWork((s) => s.data.speakers);
  const channels = useWork((s) => s.data.channels);
  const done = useOutcome();
  const attrs = cardAttrs(node.toJSON() as Doc);
  const card: CardRef = { ...attrs, node: node.toJSON() as Doc };
  return (
    <NodeViewWrapper
      as="section"
      data-tint={CARD_TINTS[attrs.kind]}
      data-sent={host && sent}
      data-testid="card"
      className="sd-box px-3 py-2"
    >
      <div contentEditable={false} className="mb-1 flex flex-wrap items-center gap-1">
        {host ? (
          <>
            <span className="flex min-w-0 flex-1 flex-col">
              {attrs.title ? <strong className="text-sm">{attrs.title}</strong> : null}
              <CardMeta card={card} />
            </span>
            <CardButtons card={card} onDone={done} />
          </>
        ) : (
          <>
            <Select
              size="sm"
              className="w-20"
              aria-label="卡片的種類"
              value={attrs.kind}
              onValueChange={(kind: CardKind) => updateAttributes({ kind })}
              options={CARD_KINDS.map((k) => ({ value: k, label: CARD_NAMES[k] }))}
            />
            <input
              aria-label="卡片的標題"
              placeholder="標題（只有自己看得到）"
              value={attrs.title}
              maxLength={200}
              onChange={(e) => updateAttributes({ title: e.target.value })}
              className={titleClass}
            />
            {speakers.length ? (
              <Select
                size="sm"
                className="w-32"
                aria-label="說話者"
                value={speakers.some((s) => s.id === attrs.speaker) ? attrs.speaker : NONE}
                onValueChange={(v) => updateAttributes({ speaker: v === NONE ? '' : v })}
                options={[
                  { value: NONE, label: '沒有說話者' },
                  ...speakers.map((s) => ({ value: s.id, label: s.name || '（沒有名字）' })),
                ]}
              />
            ) : null}
            <Select
              size="sm"
              className="w-24"
              aria-label="送到哪裡"
              value={channelOf(attrs)?.id ?? ''}
              onValueChange={(channel) => updateAttributes({ channel })}
              options={channels.map((c) => ({ value: c.id, label: c.name || '（沒有名稱）' }))}
            />
            <IconButton
              size="sm"
              variant="ghost"
              icon={<Copy />}
              label="複製這張卡片的內文"
              onClick={async () => done(await copyCard(card))}
            />
            <IconButton
              size="sm"
              variant="ghost"
              icon={<Ungroup />}
              label="拆掉卡片，留下文字"
              onClick={() => (node.textContent ? unwrap(props) : deleteNode())}
            />
          </>
        )}
      </div>
      <NodeViewContent className="sd-body" />
    </NodeViewWrapper>
  );
}

export function CalloutView(props: NodeViewProps) {
  const { node, updateAttributes } = props;
  const host = useDesk((s) => s.host);
  const attrs = calloutAttrs(node.toJSON() as Doc);
  /* 主持時開合只影響畫面，不改劇本 */
  const [open, setOpen] = useState(!attrs.folded);
  useEffect(() => setOpen(!attrs.folded), [attrs.folded]);
  const toggle = () => (host ? setOpen(!open) : updateAttributes({ folded: open }));
  return (
    <NodeViewWrapper as="aside" data-tint={CALLOUT_TINTS[attrs.kind]} className="sd-box px-3 py-2">
      <div contentEditable={false} className="flex flex-wrap items-center gap-1">
        <IconButton
          size="sm"
          variant="ghost"
          icon={open ? <ChevronDown /> : <ChevronRight />}
          label={open ? '收起來' : '打開'}
          aria-expanded={open}
          onClick={toggle}
        />
        {host ? (
          <span className="min-w-0 text-sm">
            <span className="sd-kind font-bold">{CALLOUT_NAMES[attrs.kind]}</span>
            {attrs.title ? <strong className="ml-2">{attrs.title}</strong> : null}
          </span>
        ) : (
          <>
            <Select
              size="sm"
              className="w-28"
              aria-label="框的種類"
              value={attrs.kind}
              onValueChange={(kind: CalloutKind) => updateAttributes({ kind })}
              options={CALLOUT_KINDS.map((k) => ({ value: k, label: CALLOUT_NAMES[k] }))}
            />
            <input
              aria-label="框的標題"
              placeholder="標題"
              value={attrs.title}
              maxLength={200}
              onChange={(e) => updateAttributes({ title: e.target.value })}
              className={titleClass}
            />
            <IconButton
              size="sm"
              variant="ghost"
              icon={<Ungroup />}
              label="拆掉框，留下內容"
              onClick={() => unwrap(props)}
            />
          </>
        )}
      </div>
      <NodeViewContent className={open ? 'sd-body mt-1' : 'hidden'} />
    </NodeViewWrapper>
  );
}

export function PictureView({ node, updateAttributes, selected }: NodeViewProps) {
  const host = useDesk((s) => s.host);
  const { asset, alt, width } = node.attrs;
  const [url, setUrl] = useState<string | null | undefined>();
  useEffect(() => {
    let alive = true;
    void assets.url(asset).then(
      (u) => alive && setUrl(u ?? null),
      () => alive && setUrl(null),
    );
    return () => {
      alive = false;
    };
  }, [asset]);
  return (
    <NodeViewWrapper>
      {url ? (
        <img src={url} alt={alt} style={{ width: `${width}%` }} className="rounded-md" />
      ) : (
        <p className="rounded-md border border-border border-dashed p-4 text-sm text-muted">
          {url === null ? '找不到這張圖，可能已經從這個瀏覽器清掉了。' : '讀取圖片…'}
        </p>
      )}
      {selected && !host ? (
        <div contentEditable={false} className="mt-2 flex max-w-md items-center gap-3">
          <Slider
            aria-label="圖片的寬度"
            value={width}
            min={10}
            max={100}
            step={5}
            unit="%"
            onChange={(v) => updateAttributes({ width: v })}
          />
          <input
            aria-label="圖片的說明"
            placeholder="圖片的說明"
            value={alt}
            maxLength={200}
            onChange={(e) => updateAttributes({ alt: e.target.value })}
            className={titleClass}
          />
        </div>
      ) : null}
    </NodeViewWrapper>
  );
}
