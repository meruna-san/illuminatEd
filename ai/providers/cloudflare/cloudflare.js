
// ==========================================
// ILLUMINATED — CLOUDFLARE AI PROVIDER
// ==========================================

window.CloudflareAI = {

    async request(body) {
        const { data, error } =
            await window.supabaseClient.functions.invoke(
                "ai-generate",
                { body }
            );

        if (error) {
            console.error("AI request failed:", error);
            throw new Error("AI request failed. Please try again.");
        }

        if (!data?.success) {
            throw new Error(data?.error || "AI request failed.");
        }

        return data;
    },

    // Existing stateless generation.
    // Flashcards, Notes, Quiz and Study Rescue keep using this.
    async generate(message) {
        const data = await this.request({ message });

        const answer =
            data.result?.choices?.[0]?.message?.content;

        if (typeof answer !== "string" || !answer.trim()) {
            throw new Error("AI returned an empty response.");
        }

        return answer.trim();
    },

    // PhileNova conversational generation.
    async chat(message, conversationId = null) {
        const body = {
            message,
            conversation_mode: true
        };

        if (conversationId) {
            body.conversation_id = conversationId;
        }

        const data = await this.request(body);

        const answer =
            data.result?.choices?.[0]?.message?.content;

        if (typeof answer !== "string" || !answer.trim()) {
            throw new Error("PhileNova returned an empty response.");
        }

        return {
            answer: answer.trim(),
            conversationId: data.conversation_id,
            title: data.conversation_title || null
        };
    },

    // Conversation management.
    async manage(action, options = {}) {
        return await this.request({
            action,
            ...options
        });
    }

};
