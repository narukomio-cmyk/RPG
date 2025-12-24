
import { GoogleGenAI } from "@google/genai";

// Always use the process.env.API_KEY directly for initialization.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const getBattleFlavorText = async (playerName: string, enemyName: string, actionName: string, damage: number, isEnemyTurn: boolean) => {
  try {
    const prompt = isEnemyTurn 
      ? `${enemyName}が${playerName}に攻撃し、${damage}のダメージを与えました。この状況をRPGのバトルログ風に短く盛り上がる一文で表現してください（日本語）。`
      : `${playerName}が${enemyName}にスキル「${actionName}」を使い、${damage}のダメージを与えました。この状況をRPGのバトルログ風に短く盛り上がる一文で表現してください（日本語）。`;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        maxOutputTokens: 100,
        // When maxOutputTokens is set, thinkingBudget should be configured.
        thinkingConfig: { thinkingBudget: 0 }
      }
    });
    // Access response.text as a property.
    return response.text?.trim() || "戦闘は激しさを増している！";
  } catch (error) {
    console.error("Gemini flavor text error:", error);
    return "激しい火花が散る！";
  }
};

export const getEnemyIntro = async (enemyName: string, isBoss: boolean) => {
  try {
    const prompt = isBoss 
      ? `ついに現れた最後の強敵「${enemyName}」。絶望感と期待が入り混じるような登場シーンを一文で表現してください。`
      : `道中で「${enemyName}」に遭遇した。不気味な雰囲気や威圧感を一文で表現してください。`;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        maxOutputTokens: 100,
        // When maxOutputTokens is set, thinkingBudget should be configured.
        thinkingConfig: { thinkingBudget: 0 }
      }
    });
    // Access response.text as a property.
    return response.text?.trim() || `${enemyName}が現れた！`;
  } catch (error) {
    console.error("Gemini intro error:", error);
    return `${enemyName}が姿を現した！`;
  }
};
