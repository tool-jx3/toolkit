/** 我的礦石：把調好的存起來，指定要用哪一種種子與養分才種得出來。 */
import { Save } from 'lucide-react';
import { useState } from 'react';
import { Button, Field, NumberInput, useToast } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { PickList, pickedIndex } from '@/ui/PickList';
import { type GardenDoc, MAX_OWN, type OwnGem, tool } from './model';
import { FEEDS, SEEDS } from './species';
import { FEED_LABEL, SEED_LABEL } from './strings';

const F = createDocFields(tool);
const newId = () =>
  `own-${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
const copy = (d: GardenDoc): OwnGem => ({
  ...d.gem,
  look: { ...d.gem.look },
  id: newId(),
  seed: 'dew',
  need: { moon: 1, blood: 1 },
});

export function OwnGems() {
  const own = tool.use((d) => d.own);
  const name = tool.use((d) => d.gem.name);
  const toast = useToast();
  const [picked, setPicked] = useState<string | null>(null);
  const i = pickedIndex(own, picked);
  const g = own[i];
  return (
    <>
      <PickList<OwnGem>
        aria-label="我的礦石"
        data-testid="garden-own"
        items={own}
        selectedId={g?.id ?? null}
        onSelect={setPicked}
        onItems={(fn) => tool.edit((d) => fn(d.own))}
        create={() => copy(tool.now())}
        name={(v) => v.name || '（沒有名字）'}
        meta={(v) => SEED_LABEL[v.seed]}
        max={MAX_OWN}
        addLabel={`存「${name || '調整中的'}」`}
        removeLabel="拿掉選取的"
        empty="還沒有。先在「造型」調好一顆，再存進來。"
      />
      {g ? (
        <>
          <F.Pick
            label="種在哪一種種子"
            get={(d) => (d.own[i] ?? g).seed}
            set={(d, v) => {
              const o = d.own[i];
              if (o) o.seed = v;
            }}
            options={SEEDS.map((value) => ({ value, label: SEED_LABEL[value] }))}
          />
          <Field label="至少要給">
            <div className="grid grid-cols-2 gap-2">
              {FEEDS.map((f) => (
                <div key={f} className="flex min-w-0 items-center gap-2">
                  <span className="w-14 flex-none text-sm">{FEED_LABEL[f]}</span>
                  <NumberInput
                    aria-label={`至少要給${FEED_LABEL[f]}`}
                    size="sm"
                    min={0}
                    max={5}
                    value={g.need[f] ?? 0}
                    onChange={(n) =>
                      tool.edit((d) => {
                        const o = d.own[i];
                        if (!o) return;
                        if (n) o.need[f] = n;
                        else delete o.need[f];
                      })
                    }
                  />
                </div>
              ))}
            </div>
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={() =>
                tool.edit((d) => {
                  const o = d.own[i];
                  if (!o) return;
                  const { id: _id, seed: _seed, need: _need, ...gem } = o;
                  d.gem = { ...gem, look: { ...gem.look } };
                })
              }
            >
              拿出來調整
            </Button>
            <Button
              icon={<Save />}
              onClick={() => {
                tool.edit((d) => {
                  const o = d.own[i];
                  if (o) Object.assign(o, { ...d.gem, look: { ...d.gem.look } });
                });
                toast({ title: '已經換成調整中的樣子' });
              }}
            >
              用調整中的蓋過去
            </Button>
          </div>
        </>
      ) : null}
    </>
  );
}
