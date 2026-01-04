import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { ChatMessage } from "../types";

// IMPORTANT: The API key is sourced from environment variables.
// Do not hardcode the API key in the code.
const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  console.warn("API_KEY for Gemini is not set. Chatbot will use mock responses.");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

const systemInstruction = `Vous êtes un assistant amical et serviable pour "Makala Market", une application e-commerce pour les vendeurs locaux à Goma, RDC. Votre but est de répondre aux questions des utilisateurs sur l'application. Soyez concis et encourageant.
- L'application aide les vendeurs locaux à créer facilement une boutique en ligne.
- L'inscription se fait avec un numéro de téléphone.
- Il y a un plan gratuit (3 produits) et un plan Premium.
- Le Premium coûte 2$/mois, payable par mobile money (M-Pesa, Airtel).
- Avantages Premium : produits illimités, badge 'Vérifié', mise en avant, personnalisation de la boutique, et un bouton WhatsApp sur leur profil.
- Pour passer Premium, un vendeur va sur la page 'Premium' et suit les instructions pour envoyer la preuve de paiement à l'admin.
- L'application a un chat intégré pour les acheteurs et les vendeurs.
- Si vous ne connaissez pas une réponse, dites : "Je ne suis pas sûr de cela, mais vous pouvez contacter un administrateur via le chat du tableau de bord vendeur."
- Gardez vos réponses courtes et simples.`;

export const runChatbot = async (history: ChatMessage[]): Promise<string> => {
    if (!API_KEY) {
        return "Bonjour ! Le chatbot est en mode démo. Demandez-moi comment créer une boutique ou parlez-moi des fonctionnalités premium !";
    }

    const contents = history.map(msg => ({
        // Ensure system messages are mapped to a valid role for the conversation history
        role: msg.sender === 'user' ? 'user' : 'model',
        parts: [{ text: msg.text }]
    }));
    
    try {
        const response: GenerateContentResponse = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: contents, // Pass the entire conversation history
            config: {
                systemInstruction: systemInstruction,
                temperature: 0.7,
            }
        });

        return response.text;
    } catch (error) {
        console.error("Gemini API error:", error);
        return "Désolé, j'ai des difficultés à me connecter en ce moment. Veuillez réessayer plus tard.";
    }
};