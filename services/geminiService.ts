
import { GoogleGenAI, Type } from "@google/genai";
import { ProcessingResult } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export const processSubtitleTask = async (
  script: string,
  audioBase64: string | null,
  maxChars: number
): Promise<ProcessingResult> => {
  // 極めて高度な忠実性と論理的分割を必要とするため、Proモデルを選択
  const model = "gemini-3-pro-preview";
  
  const prompt = `
あなたは世界最高峰の動画字幕校閲者およびSRTエンジニアです。
入力された「脚本」の内容を**1文字も漏らさず、1文字も要約せず**、音声タイミングに同期させたSRTファイルを生成してください。

### 【絶対遵守：脚本主導の原則 (Script-First Policy)】
1. **内容は100%脚本に従う**: 
   表示するテキストの内容に関しては、音声ファイルよりも「脚本」を絶対的な正解としてください。
   音声で聞き取りにくい箇所や、BGMで消されている箇所であっても、脚本に記載がある場合は必ずその通りに書き出し、推定のタイミングでSRTに含めてください。
2. **要約・省略の完全禁止**: 
   たとえ字幕として長いと感じても、一切削ることは許されません。
   特に「しかし理想と現実の間には大きな壁がありました。世界で一番お客様を幸せにするというメッセージは掲げたものの、」といった叙述的な一節も、一字一句漏らさず全てSRTに出力してください。
   意味を凝縮したり、字幕として「入りきらない」と判断して勝手に削ることは「致命的な納品ミス」とみなされます。

### 【文字数制限と分割ルール】
- 1ブロックの最大文字数は ${maxChars} 文字です。
- 原文を維持したまま、指定文字数を超える場合はブロック（行番号）を分けてください。
- 分割の際も、言葉を削ったり変えたりせず、そのままのテキストを複数のブロックに分配してください。

### 【SRTフォーマットの厳格な維持】
1. **行番号**: 1から始まる完全な連番（1, 2, 3...）。欠番や重複は厳禁です。
2. **タイムスタンプ**: 「00:00:00,000 --> 00:00:00,000」形式。
3. **空行**: 各字幕ブロックの後に必ず「1行の空行」を入れて、次のブロック（行番号）と明確に分離してください。空行がないとSRTとして正しく認識されません。
4. **開始時間**: 音声の冒頭にある無音時間を解析し、最初のセリフが実際に始まる正確な時刻から開始してください。

### 【クリーンアップの範囲（単語は消さない）】
- 句読点（。、）は削除し、スペースに置換してください。ただし「言葉そのもの（名詞、動詞、接続詞、助詞など）」は絶対に消さないでください。
- カッコ内のト書き（例：[笑い]）のみ削除してください。
- 記号（？、！、―、・・・）は原文にある通りに維持してください。

### 【重要：自己検証プロセス】
JSONを出力する直前に、以下のチェックを必ず実行してください：
- **全文チェック**: 脚本にある全てのセンテンス、全ての単語がSRTのテキスト内に存在するか？
- **要約チェック**: 文章が短くなっていないか？意訳されていないか？
- **フォーマットチェック**: 全ての字幕ブロックの間に必ず「空行」が存在し、行番号は1からの連番になっているか？

### 出力形式 (JSON)
{
  "intermediateScript": [ { "speaker": "話者", "text": "校閲後の忠実なテキスト" } ],
  "srtContent": "脚本を完璧に再現し、空行と連番が守られたSRT文字列",
  "changes": [ { "original": "元の文", "revised": "分割・クリーンアップ後の全文", "reason": "分割位置の説明" } ]
}
`;

  const contents: any = [
    { text: `【脚本（この内容を100%忠実に再現してください）】:\n${script}` },
    { text: `【設定】1ブロック最大文字数: ${maxChars}` },
    { text: prompt }
  ];

  if (audioBase64) {
    contents.unshift({
      inlineData: {
        mimeType: "audio/mpeg", 
        data: audioBase64
      }
    });
  }

  const response = await ai.models.generateContent({
    model,
    contents: { parts: contents },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          intermediateScript: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                speaker: { type: Type.STRING },
                text: { type: Type.STRING }
              },
              required: ["speaker", "text"]
            }
          },
          srtContent: { type: Type.STRING },
          changes: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                original: { type: Type.STRING },
                revised: { type: Type.STRING },
                reason: { type: Type.STRING }
              },
              required: ["original", "revised", "reason"]
            }
          }
        },
        required: ["intermediateScript", "srtContent", "changes"]
      }
    }
  });

  return JSON.parse(response.text);
};
