/** npm 的 bcdice 沒有替這幾個檔案寫能直接用的型別（型別檔會連到產生的 JSON），這裡只在 engine.ts 用，自己轉型 */
declare module 'bcdice/lib/base';
declare module 'bcdice/lib/loader/loader';
declare module 'bcdice/lib/user_defined_dice_table';
