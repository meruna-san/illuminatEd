// ==========================================
// ILLUMINATED — CLOUDFLARE AI PROVIDER
// ==========================================

window.CloudflareAI = {

    async generate(message) {

        const { data, error } =
            await window.supabaseClient.functions.invoke(
                'ai-generate',
                {
                    body: { message }
                }
            );

        if (error) {
            console.error("AI request failed:", error);
            throw new Error("AI generation failed.");
        }

        if (!data?.success) {
            throw new Error(data?.error || "AI generation failed.");
        }

        const answer =
            data.result?.choices?.[0]?.message?.content;

        if (typeof answer !== "string" || !answer.trim()) {
            console.error("Unexpected AI response structure:", data.result);
            throw new Error("AI returned an empty response.");
        }

        return answer.trim();
    }

};