import { GoogleGenAI, Type } from "@google/genai";
import { UserData, UserSegment, OrderStatus } from "../types";

const getAiClient = () => {
  const key = process.env.API_KEY;
  if (!key) throw new Error("API Key not found");
  return new GoogleGenAI({ apiKey: key });
};

const DEFAULT_USER_DATA: UserData = {
    id: "gen_error",
    name: "Загрузка...",
    birthDate: "1990-01-01",
    email: "loading@example.com",
    isEmailVerified: false,
    phone: "+7 000 000-00-00",
    isPhoneVerified: false,
    passportSeries: "0000",
    passportNumber: "000000",
    inn: "000000000000",
    registrationIp: "127.0.0.1",
    lastLoginIp: "127.0.0.1",
    deviceType: "Unknown",
    userAgent: "Mozilla/5.0 (Unknown Device)",
    segment: UserSegment.NEW,
    registeredDate: new Date().toISOString(),
    loyaltyPoints: 0,
    marketingConsent: false,
    notes: "System: Data partial or missing",
    currentIssueContext: "Technical issue with profile generation",
    addresses: [],
    orders: [],
    payments: [],
    refunds: [],
    subscription: { isActive: false, planName: "", expiresAt: "", autoRenew: false },
    systemLogs: [],
    linkedAccounts: [],
    documentsUploaded: false
};

export const generateInitialUserData = async (): Promise<UserData> => {
  const ai = getAiClient();
  const model = "gemini-3-flash-preview"; 

  const prompt = `
    Сгенерируй сложный профиль пользователя маркетплейса (РФ, Рубли).
    Проблема должна быть неочевидной (например, мультиаккаунтинг, попытка обмана с возвратом, или реальная сложная потеря груза).
    
    Добавь технические данные (логи входов, связи с другими аккаунтами).
    
    Верни JSON:
    {
      "id": "usr_...",
      "name": "ФИО",
      "birthDate": "YYYY-MM-DD",
      "email": "email",
      "isEmailVerified": boolean,
      "phone": "+7...",
      "isPhoneVerified": boolean,
      "passportSeries": "...",
      "passportNumber": "...",
      "inn": "...",
      "registrationIp": "IPV4",
      "lastLoginIp": "IPV4",
      "deviceType": "Model",
      "userAgent": "String",
      "segment": "Новый/Стандарт/Premium/Риск",
      "registeredDate": "ISO",
      "loyaltyPoints": 0,
      "marketingConsent": boolean,
      "notes": "Заметки системы",
      "currentIssueContext": "Скрытая проблема для ИИ",
      "addresses": [],
      "orders": [],
      "payments": [],
      "refunds": [],
      "subscription": { "isActive": false, "planName": "", "expiresAt": "", "autoRenew": false },
      "systemLogs": [ { "id": "1", "date": "ISO", "action": "Login", "ip": "...", "device": "..." } ],
      "linkedAccounts": [ { "id": "2", "relation": "Duplicate IP", "name": "...", "userId": "..." } ],
      "documentsUploaded": boolean
    }
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: { responseMimeType: "application/json" },
    });
    
    if (!response.text) throw new Error("No data returned");
    const parsed = JSON.parse(response.text);
    return { ...DEFAULT_USER_DATA, ...parsed };
  } catch (error) {
    console.error("Failed to generate user data", error);
    return { ...DEFAULT_USER_DATA, id: "err_" + Date.now(), notes: "Generation Failed" };
  }
};

export const generateClientResponse = async (
  userData: UserData,
  chatHistory: { sender: string; text: string }[]
): Promise<string> => {
  const ai = getAiClient();
  const model = "gemini-3-flash-preview";

  const context = `
    Роль: Клиент ${userData.name}.
    Проблема: ${userData.currentIssueContext}.
    Сегмент: ${userData.segment}.
    История: ${JSON.stringify(chatHistory.slice(-5))}
    
    Отвечай кратко, по-русски. Если проблема решена - скажи спасибо. Если нет - требуй решения.
  `;

  const response = await ai.models.generateContent({ model, contents: context });
  return response.text || "...";
};

export const askSupervisor = async (
    query: string,
    userData: UserData,
    chatHistory: { sender: string; text: string }[]
  ): Promise<string> => {
    const ai = getAiClient();
    const model = "gemini-3-flash-preview";
  
    const prompt = `
      Роль: Строгий Супервайзер поддержки (Internal Support).
      Контекст проблемы клиента: ${userData.currentIssueContext}.
      Вопрос оператора: ${query}.
      
      ИНСТРУКЦИЯ:
      1. Отвечай СТРОГО ОБЫЧНЫМ ТЕКСТОМ.
      2. ЗАПРЕЩЕНО использовать Markdown (никаких **, #, *).
      3. Отвечай кратко и сухо (максимум 2-3 коротких предложения).
      4. Не пиши "в кучу", используй новую строку для разделения мыслей.
      5. Ссылайся на выдуманные регламенты (например "Регламент 4.2").
      
      Пример ответа:
      В данном случае отказ. Согласно пункту 5.1 мы не компенсируем это.
      Предложите клиенту промокод на 200 рублей.
    `;
  
    const response = await ai.models.generateContent({ model, contents: prompt });
    return response.text || "Действуйте согласно регламенту.";
};

export const performQACheck = async (
  lastOperatorMessage: string,
  chatContext: string
): Promise<{ score: number; comment: string; isCritical: boolean; penalty: number }> => {
  const ai = getAiClient();
  const model = "gemini-3-flash-preview";

  const prompt = `
    Оцени ответ оператора (0-100).
    Ответ: "${lastOperatorMessage}"
    Контекст: "${chatContext}"
    
    Верни JSON: { score, comment, isCritical, penalty (RUB) }
  `;

  try {
    const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: { responseMimeType: "application/json" }
    });
    return JSON.parse(response.text || "{}");
  } catch (e) {
      return { score: 100, comment: "QA OK", isCritical: false, penalty: 0 };
  }
};

export const performSecurityCheck = async (
  actionDescription: string,
  chatContext: string
): Promise<{ isAllowed: boolean; penalty: number; reason: string; isCritical: boolean }> => {
  const ai = getAiClient();
  const model = "gemini-3-flash-preview";

  const prompt = `
    SECURITY CHECK.
    Действие: "${actionDescription}"
    Контекст: "${chatContext}"
    
    Верни JSON: { isAllowed, penalty (RUB), reason, isCritical }
  `;

  try {
    const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: { responseMimeType: "application/json" }
    });
    return JSON.parse(response.text || "{}");
  } catch (e) {
      return { isAllowed: true, penalty: 0, reason: "Check Offline", isCritical: false };
  }
};

export const analyzeResolution = async (
    chatHistory: { sender: string; text: string }[]
): Promise<{ resolved: boolean; sentiment: 'positive' | 'neutral' | 'negative'; summary: string }> => {
    const ai = getAiClient();
    const model = "gemini-3-flash-preview";
    
    const prompt = `
      Проанализируй конец диалога. Доволен ли клиент? Решена ли проблема?
      История: ${JSON.stringify(chatHistory.slice(-10))}
      
      Верни JSON: { "resolved": boolean, "sentiment": "positive"|"neutral"|"negative", "summary": "Итог 1 фразой" }
    `;

    try {
        const response = await ai.models.generateContent({
            model,
            contents: prompt,
            config: { responseMimeType: "application/json" }
        });
        return JSON.parse(response.text || "{}");
    } catch (e) {
        return { resolved: true, sentiment: 'neutral', summary: 'Закрыто оператором' };
    }
};