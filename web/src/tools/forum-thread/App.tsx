/** 匿名論壇產生器：三種版面的討論串截圖。規格：docs/refactor/specs/forum-thread.md */
import { ClipboardPaste } from 'lucide-react';
import { useDeferredValue, useMemo, useState } from 'react';
import { Button, Field, Section, Tabs, TextArea } from '@/ui';
import { DocToolShell, PictureExport, PictureStage } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { PickList, pickedIndex } from '@/ui/PickList';
import { forumPicture } from './art';
import {
  codeOf,
  type ForumDoc,
  MAX_POSTS,
  newPost,
  type Post,
  parsePosts,
  STYLES,
  tool,
  VOTES,
} from './model';
import { S, STYLE_LABEL, VOTE_LABEL } from './strings';

const F = createDocFields(tool);

function PostsTab() {
  const posts = tool.use((d) => d.posts);
  const style = tool.use((d) => d.style);
  const [id, setId] = useState<string | null>(null);
  const i = pickedIndex(posts, id);
  const p = posts[i];
  const code = tool.use((d) => (i < 0 ? '' : codeOf(d, i)));
  const on = <K extends keyof Post>(k: K) => ({
    get: (d: ForumDoc) => (d.posts[i] ?? newPost())[k],
    set: (d: ForumDoc, v: Post[K]) => {
      const x = d.posts[i];
      if (x) x[k] = v;
    },
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="每一樓" persistKey="forum-thread:posts">
        <PickList
          aria-label="樓層"
          items={posts}
          selectedId={p?.id ?? null}
          onSelect={setId}
          onItems={(fn) => tool.edit((d) => fn(d.posts))}
          create={() => newPost()}
          name={(x, k) =>
            `${k + 1}. ${x.deleted ? '（已刪除）' : x.text.split('\n')[0] || '（空白）'}`
          }
          meta={(x) => x.who}
          max={MAX_POSTS}
          addLabel="加一樓"
          removeLabel="拿掉這樓"
          empty="還沒有留言。"
        />
      </Section>
      {p ? (
        <Section title={`第 ${i + 1} 樓`} persistKey="forum-thread:post">
          <F.Text label="內容" rows={4} maxLength={1500} testId="forum-text" {...on('text')} />
          <F.Text
            label="這樓是誰"
            hint={`玩家看不到。同一個人代號一樣，現在是 ${code}。`}
            maxLength={30}
            {...on('who')}
          />
          <F.Text
            label="顯示的名字"
            hint="空白就用版面預設的名字。"
            maxLength={24}
            {...on('name')}
          />
          <F.Text
            label="時間"
            hint="空白就自動往後排；寫「2003/10/10 03:00」後面的樓會接著算。"
            maxLength={30}
            {...on('time')}
          />
          {style === 'bbs' && i > 0 ? (
            <F.Seg
              label="推文"
              {...on('vote')}
              options={VOTES.map((v) => ({ value: v, label: VOTE_LABEL[v] }))}
            />
          ) : null}
          {style === 'modern' ? <F.Num label="讚數" min={0} max={999999} {...on('likes')} /> : null}
          <F.Switch label="這樓已經被刪除" {...on('deleted')} />
        </Section>
      ) : null}
    </div>
  );
}
function PasteTab() {
  const [text, setText] = useState('');
  const found = useMemo(() => parsePosts(text), [text]);
  const put = (add: boolean) => {
    tool.edit((d) => {
      d.posts = (add ? [...d.posts, ...found] : found).slice(0, MAX_POSTS);
    });
    setText('');
  };
  return (
    <Section title="一次貼上" persistKey="forum-thread:paste">
      <Field
        label="整段對話"
        hint="「名字：內容」開新的一樓，下一行接在同一樓；空一行也會換樓。名字只給你看。"
      >
        <TextArea
          rows={9}
          value={text}
          data-testid="forum-paste"
          placeholder={'樓主：有人在嗎\n路人：在\n我一直都在'}
          onChange={(e) => setText(e.target.value)}
        />
      </Field>
      <div className="flex flex-wrap gap-2">
        <Button
          icon={<ClipboardPaste />}
          variant="primary"
          disabled={!found.length}
          onClick={() => put(false)}
        >
          換成這 {found.length} 樓
        </Button>
        <Button disabled={!found.length} onClick={() => put(true)}>
          接在後面
        </Button>
      </div>
    </Section>
  );
}
function LookTab() {
  const n = tool.use((d) => d.posts.length);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="版面" persistKey="forum-thread:look">
        <F.Seg
          label="種類"
          {...F.on('style')}
          options={STYLES.map((v) => ({ value: v, label: STYLE_LABEL[v] }))}
        />
        <F.Text label="看板" maxLength={30} {...F.on('board')} />
        <F.Text label="標題" maxLength={80} testId="forum-title" {...F.on('title')} />
        <F.Text label="沒寫名字時叫什麼" maxLength={20} {...F.on('anon')} />
        <F.Text label="最下面的字" maxLength={80} {...F.on('footer')} />
        <F.Switch label="顯示代號" {...F.on('showId')} />
        <F.Slide label="寬" unit="px" min={480} max={1200} step={20} {...F.on('width')} />
        <F.Slide label="字的大小" unit="px" min={14} max={32} {...F.on('size')} />
      </Section>
      <Section title="時間與樓層" persistKey="forum-thread:time">
        <F.Text
          label="第 1 樓的時間"
          hint="寫成「2003/10/09 23:41」。"
          maxLength={30}
          {...F.on('start')}
        />
        <F.Num label="平均多久一樓" unit="分" min={0} max={1440} {...F.on('gap')} />
        <F.Slide
          label="只顯示到第幾樓"
          hint="0 是全部。"
          min={0}
          max={Math.max(1, n)}
          {...F.on('shown')}
        />
        <Button
          onClick={() =>
            tool.edit((d) => {
              d.seed = (d.seed % 99999) + 1;
            })
          }
        >
          換一批代號和時間
        </Button>
      </Section>
    </div>
  );
}
export function App() {
  const live = tool.use((d) => d);
  const d = useDeferredValue(live);
  const picture = useMemo(() => forumPicture(d), [d]);
  const name = d.title.trim() || S.name;
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="posts"
          items={[
            { value: 'posts', label: '樓層', content: <PostsTab /> },
            { value: 'paste', label: '一次貼上', content: <PasteTab /> },
            { value: 'look', label: '版面', content: <LookTab /> },
            {
              value: 'output',
              label: '匯出',
              content: (
                <PictureExport
                  current={{ name, picture }}
                  bundle={{
                    label: '逐樓公開（ZIP）',
                    name: `${name}-逐樓公開`,
                    build: () => ({
                      pictures: d.posts.map((_, i) => ({
                        name: `${String(i + 1).padStart(2, '0')}-到第 ${i + 1} 樓`,
                        picture: forumPicture(d, i + 1),
                      })),
                    }),
                  }}
                />
              ),
            },
          ]}
        />
      }
      preview={<PictureStage picture={picture} label="論壇預覽" testId="forum-canvas" />}
    />
  );
}
