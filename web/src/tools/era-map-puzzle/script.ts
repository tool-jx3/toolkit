/**
 * GM 台本（規格 3.10）：純文字（換行 \n），「下載 TXT」「複製」與 GM 整組 ZIP 用同一段。
 * 內容：FILE 代碼、標題、兩個時代、答案；怎麼帶；導入；開始的那一句與每一步（誰念、哪一間、線索、數字、下一站）；
 * 地點的對照；三段提示；解開之後；GM 備忘。
 */
import { type Doc, PLACE_INDEXES, SIDES, type Side, sideLetter } from './model';
import { buildCards, clueText, fileCodeOf, hintLines, routeSteps } from './puzzle';
import { S } from './strings';

const roomLine = (d: Doc, side: Side, place: number): string =>
  S.script.room(
    sideLetter(side),
    d.rooms[side][place] || S.sheet.empty,
    clueText(d, side, place) || S.sheet.empty,
  );

export function scriptText(d: Doc, code = fileCodeOf(d)): string {
  const steps = routeSteps(d);
  const cards = buildCards(d);
  const out: string[] = [
    S.script.head(code),
    `◆ ${d.title || S.sheet.empty}`,
    S.script.eras(d.eras[0] || S.sheet.empty, d.eras[1] || S.sheet.empty),
    S.script.answer(d.answer),
    '',
    S.script.runTitle,
    ...S.script.run,
    '',
    S.script.introTitle,
    d.story.intro.trim() || S.script.none,
    '',
    S.script.startTitle(roomLine(d, d.first, d.order[0])),
  ];
  for (const st of steps) {
    const after = steps[st.k + 1];
    const next = after
      ? S.script.stepNext(roomLine(d, st.side, cards[st.side][st.place].next))
      : S.script.stepEnd;
    out.push(S.script.step(st.k + 1, roomLine(d, st.side, st.place), st.digit, next));
  }
  out.push('', S.script.pairsTitle);
  for (const i of PLACE_INDEXES) out.push(S.script.pair(roomLine(d, 0, i), roomLine(d, 1, i)));
  out.push('', S.script.hintsTitle);
  hintLines(d).forEach((h, i) => {
    out.push(`${i + 1}. ${h}`);
  });
  out.push(S.script.stuck, '', S.script.endTitle);
  if (d.story.separateEndings) {
    for (const s of SIDES)
      out.push(`${sideLetter(s)}　${d.story.endings[s].trim() || S.script.noEnding}`);
  } else out.push(d.story.ending.trim() || S.script.noEnding);
  out.push('', S.script.notesTitle, d.story.notes.trim() || S.script.none, '');
  return out.join('\n');
}
