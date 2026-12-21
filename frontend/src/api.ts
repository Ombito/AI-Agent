const API = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

export type User = { id: string; name: string; email: string; created_at: string };
export type BotRecord = { id:string; name:string; description:string; instructions:string; language:string; status:"Draft"|"Active"|"Paused"; welcome:string; marketplace_template_id?:string|null; marketplace_image_url?:string|null; created_at?:string; updated_at?:string };
export type MarketplaceBotRecord = { id:string; name:string; category:string; description:string; instructions:string; welcome:string; pricing_tier:"free"|"paid"|"premium"; price_label:string; icon_key:string; icon_color:string; image_url:string; price_amount:number; currency:string; billing_period:string; compute_class:string; usage_price_per_1k:number; featured:boolean; trending:boolean; installs_count:number; installed:boolean };
export type KnowledgeRecord = { id:string; title:string; content:string; file_name?:string|null; mime_type?:string|null; created_at?:string; updated_at?:string };
export type ConversationRecord = { id:string; bot_id:string|null; customer_name:string; channel:"WEB_CHAT"|"WHATSAPP"|"TELEGRAM"|"DISCORD"; status:string; created_at:string; updated_at:string };
export type MessageRecord = { id:string; role:"USER"|"ASSISTANT"|"SYSTEM"|"AGENT"; content:string; created_at:string };
export type ConversationDetail = ConversationRecord & { messages:MessageRecord[] };
export type ChannelRecord = { id:string; provider:string; connected:boolean; display_name:string|null; external_account_id:string|null; bot_id:string|null; webhook_url:string|null; created_at:string; updated_at:string };
export type Overview = { bot_count:number; active_bots:number; conversation_count:number; open_conversations:number; connected_channels:number; message_count:number; channel_breakdown:Record<string,number> };

export const token = {
  get: () => localStorage.getItem("agentflow_token"),
  set: (value: string | null) => value ? localStorage.setItem("agentflow_token", value) : localStorage.removeItem("agentflow_token")
};
export async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !(options.body instanceof FormData)) headers.set("Content-Type", "application/json");
  const t = token.get();
  if (t) headers.set("Authorization", `Bearer ${t}`);
  const res = await fetch(`${API}/api/v1${path}`, { ...options, headers });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    if (res.status === 401) token.set(null);
    throw new Error(body.detail || `Request failed (${res.status})`);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}
const json = (method:string, body?:unknown):RequestInit => ({method, ...(body === undefined ? {} : {body:JSON.stringify(body)})});
export const api = {
  register:(body:{name:string;email:string;password:string})=>request<{user:User;token:string}>("/auth/register",json("POST",body)),
  login:(body:{email:string;password:string})=>request<{user:User;token:string}>("/auth/login",json("POST",body)),
  me:()=>request<User>("/auth/me"),
  databaseCheck:()=>request<{database:string;schema:string;users_table_count:number;authenticated_user_exists:boolean;authenticated_email:string}>("/auth/database-check"),
  bots:()=>request<BotRecord[]>("/bots"),
  marketplace:()=>request<MarketplaceBotRecord[]>("/bots/marketplace"),
  installMarketplaceBot:(templateId:string)=>request<BotRecord>(`/bots/marketplace/${templateId}/install`,json("POST")),
  marketplaceCheckout:(templateId:string)=>request<{merchant_reference:string;order_tracking_id:string;redirect_url:string;status:string}>(`/payments/pesapal/marketplace/${templateId}/checkout`,json("POST")),
  paymentStatus:(reference:string)=>request<{merchant_reference:string;status:string;amount:number;currency:string;marketplace_template_id:string|null}>(`/payments/pesapal/status/${encodeURIComponent(reference)}`),
  createBot:(body:BotRecord)=>request<BotRecord>("/bots",json("POST",body)),
  updateBot:(id:string,body:Partial<BotRecord>)=>request<BotRecord>(`/bots/${id}`,json("PATCH",body)),
  deleteBot:(id:string)=>request(`/bots/${id}`,json("DELETE")),
  knowledge:()=>request<KnowledgeRecord[]>("/knowledge"),
  uploadKnowledge:(title:string,file:File)=>{const body=new FormData();body.append("title",title);body.append("file",file);return request<KnowledgeRecord>("/knowledge/upload",{method:"POST",body});},
  createKnowledge:(body:KnowledgeRecord)=>request<KnowledgeRecord>("/knowledge",json("POST",body)),
  updateKnowledge:(id:string,body:Partial<KnowledgeRecord>)=>request<KnowledgeRecord>(`/knowledge/${id}`,json("PATCH",body)),
  deleteKnowledge:(id:string)=>request(`/knowledge/${id}`,json("DELETE")),
  conversations:()=>request<ConversationRecord[]>("/conversations"),
  conversation:(id:string)=>request<ConversationDetail>(`/conversations/${id}`),
  testBot:(botId:string,message:string,conversationId?:string)=>request<{conversation_id:string;user_message:MessageRecord;assistant_message:MessageRecord}>(`/bots/${botId}/test-chat`,json("POST",{message,...(conversationId?{conversation_id:conversationId}:{})})),
  updateConversation:(id:string,status:string)=>request(`/conversations/${id}`,json("PATCH",{status})),
  addMessage:(id:string,role:string,content:string)=>request<MessageRecord>(`/conversations/${id}/messages`,json("POST",{role,content})),
  channels:()=>request<ChannelRecord[]>("/channels"),
  connectTelegram:(body:{bot_token:string;bot_id:string})=>request<ChannelRecord>("/channels/telegram/connect",json("POST",body)),
  connectWhatsApp:(body:{phone_number_id:string;waba_id:string;access_token:string;verify_token:string;app_secret:string;bot_id:string})=>request<ChannelRecord>("/channels/whatsapp/connect",json("POST",body)),
  updateChannel:(provider:string,body:unknown)=>request<ChannelRecord>(`/channels/${provider}`,json("PATCH",body)),
  disconnectChannel:(provider:string)=>request(`/channels/${provider}`,json("DELETE")),
  overview:()=>request<Overview>("/analytics/overview"),
  subscription:()=>request<{id:string;plan:string;status:string}|null>("/billing"),
  updatePlan:(plan:string)=>request("/billing/plan",json("PATCH",{plan}))
};
