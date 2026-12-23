/** 紙張：大小、字級、頁碼、側邊 */
import { Section } from '@/ui';
import { F, onLook, onWord, opts } from './fields';
import { tool } from './model';
import { EDGES, FOLIOS, keysOf, PAPERS, type PaperId } from './parts';

export function BookTab() {
  const custom = tool.use((d) => d.paper === 'custom');
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="書" persistKey="rulebook-page:book">
        <F.Text
          label="書名"
          hint="檔名和有些頁碼會用到。"
          maxLength={40}
          testId="rule-title"
          {...F.on('title')}
        />
        <F.Pick<PaperId>
          label="紙的大小"
          {...F.on('paper')}
          options={keysOf(PAPERS).map((value) => ({ value, label: PAPERS[value][0] }))}
        />
        {custom && (
          <>
            <F.Num label="寬" min={80} max={420} unit="mm" {...F.on('width')} />
            <F.Num label="高" min={80} max={420} unit="mm" {...F.on('height')} />
          </>
        )}
        <F.Slide label="四邊留白" min={5} max={40} unit="mm" {...F.on('margin')} />
        <F.Seg
          label="翻頁"
          {...F.on('bind')}
          options={[
            { value: 'left', label: '左翻（橫書）' },
            { value: 'right', label: '右翻（直書）' },
          ]}
        />
      </Section>
      <Section title="字" persistKey="rulebook-page:type">
        <F.Slide label="內文字級" min={5} max={16} step={0.25} unit="pt" {...F.on('size')} />
        <F.Slide label="行高" min={110} max={220} step={5} unit="%" {...F.on('leading')} />
        <F.Switch
          label="放不下時縮小字"
          hint="最小縮到 80%；還放不下，或關掉這個，就接到下一頁。"
          {...F.on('shrink')}
        />
      </Section>
      <Section title="頁碼與側邊" persistKey="rulebook-page:folio">
        <F.Num label="從第幾頁開始" min={1} max={999} {...F.on('first')} />
        <F.Pick label="頁碼" {...onLook('folio')} options={opts(FOLIOS)} />
        <F.Pick label="側邊的職業名稱" {...onLook('edge')} options={opts(EDGES)} />
        <F.Text
          label="分類的說法"
          hint="職業、流派、種族…"
          maxLength={12}
          {...onWord('category')}
        />
        <F.Text
          label="介紹的說法"
          hint="接在名字後面：點燈人的「心得」。"
          maxLength={10}
          {...onWord('intro')}
        />
        <F.Switch
          label="跨頁的前面補空白頁"
          hint="版面選「跨頁」時，讓立繪和技能攤開在同一面。"
          {...F.on('pad')}
        />
      </Section>
    </div>
  );
}
