/** 配件：書名頁、目錄、頁碼、書眉、完、版權頁 */
import { Plus, Trash2 } from 'lucide-react';
import { Button, FieldRow, Section, Show } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { qrState } from './book';
import { type BookDoc, QR_MAX, tool } from './model';

const F = createDocFields(tool);
const on = (b: boolean, text = '有') => (b ? text : '沒有');

function QrFields({ index }: { index: number }) {
  const text = tool.use((d) => d.colophon.qr[index]?.text ?? '');
  const at = (d: BookDoc) => d.colophon.qr[index] ?? { text: '', label: '', size: 22 };
  const put = (d: BookDoc, patch: Partial<ReturnType<typeof at>>) => {
    const q = d.colophon.qr[index];
    if (q) Object.assign(q, patch);
  };
  return (
    <div className="flex min-w-0 flex-col gap-2 border-border border-t pt-3">
      <F.Text
        label={`QR code ${index + 1} 的網址`}
        maxLength={1000}
        error={qrState(text) === 'long' ? '太長了，做不出 QR code。' : undefined}
        get={(d) => at(d).text}
        set={(d, x) => put(d, { text: x })}
      />
      <FieldRow>
        <F.Text
          label="下面的字"
          maxLength={60}
          get={(d) => at(d).label}
          set={(d, x) => put(d, { label: x })}
        />
        <F.Num
          label="大小"
          min={10}
          max={50}
          unit="mm"
          get={(d) => at(d).size}
          set={(d, x) => put(d, { size: x })}
        />
      </FieldRow>
      <Button
        size="sm"
        icon={<Trash2 />}
        onClick={() =>
          tool.edit((d) => {
            d.colophon.qr.splice(index, 1);
          })
        }
      >
        拿掉這個 QR code
      </Button>
    </div>
  );
}

export function PartsTab() {
  const doc = tool.use((d) => d);
  const { titlePage, toc, folio, head, ending, colophon: c } = doc;
  const v = doc.page.dir === 'v';
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Section title="書名頁" summary={on(titlePage.on)} persistKey="novel-book:title">
        <F.Switch
          label="加書名頁"
          hint={titlePage.on && !doc.title.trim() ? '先在「原稿」填書名。' : undefined}
          get={(d) => d.titlePage.on}
          set={(d, x) => {
            d.titlePage.on = x;
          }}
        />
        <Show when={titlePage.on}>
          <F.Slide
            label="書名大小"
            min={1}
            max={4}
            step={0.1}
            unit="倍"
            get={(d) => d.titlePage.scale}
            set={(d, x) => {
              d.titlePage.scale = x;
            }}
          />
          <F.Slide
            label="上下位置"
            hint="負的往上。"
            min={-60}
            max={60}
            unit="mm"
            get={(d) => d.titlePage.offset}
            set={(d, x) => {
              d.titlePage.offset = x;
            }}
          />
        </Show>
      </Section>
      <Section title="目錄" summary={on(toc.on)} persistKey="novel-book:toc">
        <F.Switch
          label="加目錄"
          get={(d) => d.toc.on}
          set={(d, x) => {
            d.toc.on = x;
          }}
        />
        <Show when={toc.on}>
          <F.Slide
            label="分幾段"
            hint="章很多時分段，省頁數。放不下會自動少一段。"
            min={1}
            max={3}
            unit="段"
            get={(d) => d.toc.columns}
            set={(d, x) => {
              d.toc.columns = x;
            }}
          />
          <Show when={v}>
            <F.Pick<BookDoc['toc']['number']>
              label="頁碼的寫法"
              get={(d) => d.toc.number}
              set={(d, x) => {
                d.toc.number = x;
              }}
              options={[
                { value: 'tcy', label: '橫著擠一格' },
                { value: 'side', label: '躺著' },
                { value: 'upright', label: '直著一個一個排' },
                { value: 'digits', label: '一二三（一〇五）' },
                { value: 'kanji', label: '國字（一百零五）' },
              ]}
            />
          </Show>
        </Show>
      </Section>
      <Section title="頁碼" summary={on(folio.on)} persistKey="novel-book:folio">
        <F.Switch
          label="印頁碼"
          get={(d) => d.folio.on}
          set={(d, x) => {
            d.folio.on = x;
          }}
        />
        <Show when={folio.on}>
          <F.Seg
            label="位置"
            get={(d) => d.folio.position}
            set={(d, x) => {
              d.folio.position = x;
            }}
            options={[
              { value: 'center', label: '中間' },
              { value: 'outside', label: '外側' },
              { value: 'inside', label: '內側' },
            ]}
          />
          <Show when={folio.position !== 'center'}>
            <F.Slide
              label="離紙邊"
              min={3}
              max={40}
              unit="mm"
              get={(d) => d.folio.inset}
              set={(d, x) => {
                d.folio.inset = x;
              }}
            />
          </Show>
          <F.Seg
            label="數字"
            get={(d) => d.folio.number}
            set={(d, x) => {
              d.folio.number = x;
            }}
            options={[
              { value: 'arabic', label: '105' },
              { value: 'digits', label: '一〇五' },
              { value: 'kanji', label: '一百零五' },
            ]}
          />
          <F.Seg
            label="兩邊"
            get={(d) => d.folio.deco}
            set={(d, x) => {
              d.folio.deco = x;
            }}
            options={[
              { value: 'plain', label: '105' },
              { value: 'dash', label: '— 105 —' },
              { value: 'paren', label: '（105）' },
            ]}
          />
        </Show>
        <F.Num
          label="從幾號開始"
          hint="內文的第一頁。書名頁、目錄不算。"
          min={1}
          max={99999}
          get={(d) => d.folio.start}
          set={(d, x) => {
            d.folio.start = x;
          }}
        />
        <Show when={folio.on}>
          <F.Switch
            label="內文第一頁不印"
            get={(d) => d.folio.hideFirst}
            set={(d, x) => {
              d.folio.hideFirst = x;
            }}
          />
        </Show>
      </Section>
      <Section title="書眉" summary={on(head.on)} persistKey="novel-book:head">
        <F.Switch
          label="在頁面上方印書名或章名"
          get={(d) => d.head.on}
          set={(d, x) => {
            d.head.on = x;
          }}
        />
        <Show when={head.on}>
          <F.Seg
            label="內容"
            get={(d) => d.head.content}
            set={(d, x) => {
              d.head.content = x;
            }}
            options={[
              { value: 'book', label: '書名' },
              { value: 'chapter', label: '章名' },
              { value: 'both', label: '都印' },
            ]}
          />
          <F.Seg
            label="位置"
            get={(d) => d.head.position}
            set={(d, x) => {
              d.head.position = x;
            }}
            options={[
              { value: 'center', label: '中間' },
              { value: 'outside', label: '外側' },
              { value: 'inside', label: '內側' },
            ]}
          />
          <F.Slide
            label="字級"
            min={5}
            max={14}
            step={0.5}
            unit="pt"
            get={(d) => d.head.size}
            set={(d, x) => {
              d.head.size = x;
            }}
          />
          <F.Seg
            label="不印的頁"
            get={(d) => d.head.hide}
            set={(d, x) => {
              d.head.hide = x;
            }}
            options={[
              { value: 'none', label: '都印' },
              { value: 'first', label: '內文第一頁' },
              { value: 'chapter', label: '每章第一頁' },
            ]}
          />
        </Show>
      </Section>
      <Section title="結尾的「完」" summary={on(ending.on)} persistKey="novel-book:ending">
        <F.Switch
          label="在最後加一行"
          get={(d) => d.ending.on}
          set={(d, x) => {
            d.ending.on = x;
          }}
        />
        <Show when={ending.on}>
          <F.Text
            label="文字"
            maxLength={30}
            get={(d) => d.ending.text}
            set={(d, x) => {
              d.ending.text = x;
            }}
          />
        </Show>
      </Section>
      <Section title="版權頁" summary={on(c.on)} persistKey="novel-book:colophon">
        <F.Switch
          label="加版權頁"
          hint="放在書的最後。空著的欄位不會印。"
          get={(d) => d.colophon.on}
          set={(d, x) => {
            d.colophon.on = x;
          }}
        />
        <Show when={c.on}>
          <F.Text
            label="社團"
            maxLength={200}
            get={(d) => d.colophon.circle}
            set={(d, x) => {
              d.colophon.circle = x;
            }}
          />
          <F.Text
            label="發行日"
            placeholder="2026 年 12 月 23 日　初版"
            maxLength={100}
            get={(d) => d.colophon.date}
            set={(d, x) => {
              d.colophon.date = x;
            }}
          />
          <F.Text
            label="印刷"
            maxLength={200}
            get={(d) => d.colophon.printer}
            set={(d, x) => {
              d.colophon.printer = x;
            }}
          />
          <F.Text
            label="聯絡"
            hint="會印在書上，想好再填。"
            rows={2}
            maxLength={500}
            get={(d) => d.colophon.contact}
            set={(d, x) => {
              d.colophon.contact = x;
            }}
          />
          <F.Text
            label="其他的話"
            rows={3}
            maxLength={2000}
            get={(d) => d.colophon.note}
            set={(d, x) => {
              d.colophon.note = x;
            }}
          />
          <F.Seg
            label="文字方向"
            get={(d) => d.colophon.dir}
            set={(d, x) => {
              d.colophon.dir = x;
            }}
            options={[
              { value: 'h', label: '橫書' },
              { value: 'v', label: '直書' },
            ]}
          />
          <F.Slide
            label="字級"
            min={6}
            max={16}
            step={0.5}
            unit="pt"
            get={(d) => d.colophon.size}
            set={(d, x) => {
              d.colophon.size = x;
            }}
          />
          <F.Slide
            label="左右位置"
            min={0}
            max={100}
            unit="%"
            get={(d) => d.colophon.x}
            set={(d, x) => {
              d.colophon.x = x;
            }}
          />
          <F.Slide
            label="上下位置"
            min={0}
            max={100}
            unit="%"
            get={(d) => d.colophon.y}
            set={(d, x) => {
              d.colophon.y = x;
            }}
          />
          {c.qr.map((_, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: 最多兩個，位置就是身分
            <QrFields key={i} index={i} />
          ))}
          {c.qr.length < QR_MAX ? (
            <Button
              icon={<Plus />}
              onClick={() =>
                tool.edit((d) => {
                  d.colophon.qr.push({ text: '', label: '', size: 22 });
                })
              }
            >
              加 QR code
            </Button>
          ) : null}
          <Show when={c.qr.length > 0}>
            <F.Slide
              label="QR code 往右"
              min={-60}
              max={60}
              unit="mm"
              get={(d) => d.colophon.qrX}
              set={(d, x) => {
                d.colophon.qrX = x;
              }}
            />
            <F.Slide
              label="QR code 往下"
              min={-60}
              max={60}
              unit="mm"
              get={(d) => d.colophon.qrY}
              set={(d, x) => {
                d.colophon.qrY = x;
              }}
            />
          </Show>
        </Show>
      </Section>
    </div>
  );
}
