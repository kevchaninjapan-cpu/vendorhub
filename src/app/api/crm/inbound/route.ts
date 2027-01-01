// A1 generic adapter retired; only the signed Resend endpoint is supported.
export async function POST() { return new Response(null,{status:404}); }
