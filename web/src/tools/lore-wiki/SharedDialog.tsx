/** 打開別人傳來的連結：先看那一頁，要的話加進自己的維基 */
import { useMemo } from 'react';
import { Button, Dialog } from '@/ui';
import { newWiki, type Page, type WikiDoc } from './model';
import { Reader } from './Reader';

const nothing = () => {};

export function SharedDialog({
  page,
  onClose,
  onTake,
}: {
  /** null＝連結不完整 */
  page: Page | null;
  onClose: () => void;
  onTake: () => void;
}) {
  const doc = useMemo<WikiDoc>(() => ({ ...newWiki(), pages: page ? [page] : [] }), [page]);
  return (
    <Dialog
      open
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
      size="xl"
      title={page ? `有人傳了「${page.title}」給你` : '這個連結打不開'}
      description={
        page
          ? '加進來之後就是你自己的一頁，改了不會影響對方。'
          : '連結不完整，讀不到內容。請對方再傳一次。'
      }
      footer={
        page ? (
          <>
            <Button onClick={onClose}>不要</Button>
            <Button variant="primary" onClick={onTake} data-testid="take-page">
              加進我的維基
            </Button>
          </>
        ) : (
          <Button onClick={onClose}>知道了</Button>
        )
      }
    >
      {page ? (
        <Reader
          id="lore-wiki-shared"
          doc={doc}
          route={`p:${page.id}`}
          onGo={nothing}
          onMissing={nothing}
        />
      ) : null}
    </Dialog>
  );
}
