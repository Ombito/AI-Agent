// import { FormEvent, useEffect, useState } from "react";
// import { Link, Navigate, Route, Routes, useNavigate, useParams } from "react-router-dom";
// import { Bot, LayoutDashboard, MessageSquare, Plus, LogOut, Sparkles, Send, ArrowLeft } from "lucide-react";
// import { request, token } from "./api";

// type BotItem = { id:string; name:string; description:string; instructions:string; language:string; status:string };
// type ChatResult = { conversation_id:string; reply:string; mode:string };
// type Msg = { role:string; content:string };

// function Auth({ register=false }: {register?:boolean}) {
//   const [email,setEmail]=useState(""); const [password,setPassword]=useState("");
//   const [workspace,setWorkspace]=useState("My workspace"); const [kind,setKind]=useState("business");
//   const [error,setError]=useState(""); const nav=useNavigate();
//   async function submit(e:FormEvent){e.preventDefault();setError("");try{
//     const data=await request<{access_token:string}>(`/auth/${register?"register":"login"}`,{method:"POST",body:JSON.stringify(register?{email,password,workspace_name:workspace,workspace_type:kind}:{email,password})});
//     token.set(data.access_token);nav("/");
//   }catch(err){setError(err instanceof Error?err.message:"Request failed");}}
//   return <div className="auth-wrap"><form className="auth-card" onSubmit={submit}><div className="brand"><Sparkles/></div><h1>{register?"Create your account":"Welcome back"}</h1><p className="muted">Your AI chatbot workspace.</p>
//     <label>Email<input type="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label>
//     <label>Password<input type="password" minLength={10} required value={password} onChange={e=>setPassword(e.target.value)}/></label>
//     {register&&<><label>Workspace name<input required value={workspace} onChange={e=>setWorkspace(e.target.value)}/></label><label>Workspace type<select value={kind} onChange={e=>setKind(e.target.value)}><option value="business">Business</option><option value="personal">Personal</option></select></label></>}
//     {error&&<p className="error">{error}</p>}<button className="primary full">{register?"Create account":"Sign in"}</button>
//     <p className="muted center">{register?"Already registered?":"New here?"} <Link to={register?"/login":"/register"}>{register?"Sign in":"Create account"}</Link></p>
//   </form></div>;
// }
// function Shell({children}:{children:React.ReactNode}) {
//   const nav=useNavigate();return <div className="shell"><aside className="sidebar"><div className="logo"><span className="brand"><Sparkles size={17}/></span>AgentFlow</div>
//     <small>WORKSPACE</small><Link to="/"><LayoutDashboard/>Overview</Link><Link to="/"><Bot/>My chatbot</Link><Link to="/"><MessageSquare/>Conversations</Link>
//     <div className="bottom"><button onClick={()=>{token.set(null);nav("/login");}}><LogOut/>Sign out</button></div></aside>
//     <main><header className="topbar">AI chatbot workspace <span className="avatar">A</span></header>{children}</main></div>;
// }
// function Dashboard(){
//   const [bots,setBots]=useState<BotItem[]>([]);const [name,setName]=useState("My AI Assistant");const [error,setError]=useState("");const [busy,setBusy]=useState(false);const nav=useNavigate();
//   async function load(){try{setBots(await request<BotItem[]>("/bots"));}catch(e){setError(e instanceof Error?e.message:"Could not load bots");}}
//   useEffect(()=>{void load();},[]);
//   async function create(e:FormEvent){e.preventDefault();setBusy(true);try{const b=await request<BotItem>("/bots",{method:"POST",body:JSON.stringify({name,description:"Your AI chatbot",instructions:"Be helpful, accurate and concise.",language:"English"})});nav(`/bots/${b.id}`);}catch(e){setError(e instanceof Error?e.message:"Create failed");}finally{setBusy(false);}}
//   return <Shell><section className="page"><p className="eyebrow">OVERVIEW</p><h1>Your chatbot workspace</h1><p className="muted">Create and manage your AI assistant.</p>
//     <div className="stats"><div><span>Chatbots</span><b>{bots.length}</b><small>In this workspace</small></div><div><span>Channels connected</span><b>0</b><small>WhatsApp and Telegram setup next</small></div><div><span>AI conversations</span><b>—</b><small>Analytics coming next</small></div></div>
//     <div className="section-title"><div><h2>Your chatbots</h2><p className="muted">Configure the assistant that talks to your users.</p></div></div>
//     <form className="create" onSubmit={create}><input value={name} onChange={e=>setName(e.target.value)} aria-label="Chatbot name"/><button className="primary" disabled={busy}><Plus size={16}/>{busy?"Creating":"Create chatbot"}</button></form>
//     {error&&<p className="error">{error}</p>}<div className="cards">{bots.map(b=><Link className="bot-card" to={`/bots/${b.id}`} key={b.id}><div className="bot-icon"><Bot/></div><b>{b.name}</b><p className="muted">{b.description||"No description yet."}</p><span>Configure chatbot →</span></Link>)}
//     {!bots.length&&<div className="empty"><Bot/><b>No chatbots yet</b><p className="muted">Create your first assistant above.</p></div>}</div>
//   </section></Shell>;
// }
// function BotPage(){
//   const {id=""}=useParams();const [bot,setBot]=useState<BotItem|null>(null);const [msgs,setMsgs]=useState<Msg[]>([]);const [input,setInput]=useState("");const [conv,setConv]=useState<string|null>(null);const [busy,setBusy]=useState(false);const [error,setError]=useState("");
//   useEffect(()=>{request<BotItem>(`/bots/${id}`).then(setBot).catch(e=>setError(e.message));},[id]);
//   async function send(e:FormEvent){e.preventDefault();if(!input.trim()||busy)return;const text=input.trim();setInput("");setMsgs(m=>[...m,{role:"user",content:text}]);setBusy(true);try{const r=await request<ChatResult>(`/bots/${id}/chat`,{method:"POST",body:JSON.stringify({message:text,conversation_id:conv})});setConv(r.conversation_id);setMsgs(m=>[...m,{role:"assistant",content:r.reply}]);}catch(e){setError(e instanceof Error?e.message:"Message failed");}finally{setBusy(false);}}
//   return <Shell><section className="page"><Link className="back" to="/"><ArrowLeft size={15}/> Back</Link><p className="eyebrow">CHATBOT</p><h1>{bot?.name||"Loading chatbot..."}</h1><p className="muted">Test your assistant before connecting a channel.</p>
//     {bot&&<div className="bot-layout"><div className="panel"><h2>Configuration</h2><p className="muted">Your current bot settings.</p><hr/><p>Status <b>{bot.status}</b></p><p>Language <b>{bot.language}</b></p><p>Description <b>{bot.description||"—"}</b></p><div className="notice">Messaging channel onboarding and knowledge uploads are the next integration milestones.</div></div>
//     <div className="panel chat"><div className="chat-head"><div className="bot-icon"><Bot/></div><div><b>Test your chatbot</b><small>Private web preview</small></div></div><div className="messages">{!msgs.length&&<div className="welcome"><Sparkles/><b>Try a conversation</b><p className="muted">Ask a question to test your assistant.</p></div>}{msgs.map((m,i)=><div key={i} className={`bubble ${m.role}`}>{m.content}</div>)}{busy&&<div className="bubble assistant">Thinking…</div>}</div><form className="composer" onSubmit={send}><input value={input} onChange={e=>setInput(e.target.value)} placeholder="Write a message..."/><button className="primary" disabled={busy||!input.trim()} aria-label="Send"><Send size={16}/></button></form>{error&&<p className="error">{error}</p>}</div></div>}
//   </section></Shell>;
// }
// export default function App(){const logged=!!token.get();return <Routes><Route path="/login" element={logged?<Navigate to="/"/>:<Auth/>}/><Route path="/register" element={logged?<Navigate to="/"/>:<Auth register/>}/><Route path="/" element={logged?<Dashboard/>:<Navigate to="/login"/>}/><Route path="/bots/:id" element={logged?<BotPage/>:<Navigate to="/login"/>}/><Route path="*" element={<Navigate to="/"/>}/></Routes>;}








// import { useEffect, useState, FormEvent } from "react";
// import { Link, Navigate, Route, Routes, useNavigate, useParams } from "react-router-dom";
// import {
//   Bot, LayoutDashboard, MessageSquare, Plus,
//   LogOut, Sparkles, Send, ArrowLeft
// } from "lucide-react";

// type BotItem = {
//   id: string;
//   name: string;
//   description: string;
//   instructions: string;
//   language: string;
//   status: string;
// };

// type Msg = { role: string; content: string };

// const STORAGE_KEY = "agentflow_demo_bots";

// function getBots(): BotItem[] {
//   return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
// }

// function saveBots(bots: BotItem[]) {
//   localStorage.setItem(STORAGE_KEY, JSON.stringify(bots));
// }

// function Shell({ children }: { children: React.ReactNode }) {
//   const navigate = useNavigate();

//   return (
//     <div className="shell">
//       <aside className="sidebar">
//         <div className="logo">
//           <span className="brand"><Sparkles size={17} /></span>
//           AgentFlow
//         </div>

//         <small>WORKSPACE</small>

//         <Link to="/"><LayoutDashboard />Overview</Link>
//         <Link to="/"><Bot />My chatbot</Link>
//         <Link to="/"><MessageSquare />Conversations</Link>

//         <div className="bottom">
//           <button onClick={() => navigate("/")}>
//             <LogOut />Demo mode
//           </button>
//         </div>
//       </aside>

//       <main>
//         <header className="topbar">
//           Frontend Preview
//           <span className="avatar">A</span>
//         </header>
//         {children}
//       </main>
//     </div>
//   );
// }

// function Dashboard() {
//   const [bots, setBots] = useState<BotItem[]>(getBots);
//   const [name, setName] = useState("My AI Assistant");
//   const navigate = useNavigate();

//   function create(e: FormEvent) {
//     e.preventDefault();

//     const bot: BotItem = {
//       id: crypto.randomUUID(),
//       name,
//       description: "Your AI chatbot",
//       instructions: "Be helpful, accurate and concise.",
//       language: "English",
//       status: "draft"
//     };

//     const updated = [...bots, bot];
//     saveBots(updated);
//     setBots(updated);
//     navigate(`/bots/${bot.id}`);
//   }

//   return (
//     <Shell>
//       <section className="page">
//         <p className="eyebrow">OVERVIEW</p>
//         <h1>Your chatbot workspace</h1>
//         <p className="muted">Create and manage your AI assistants.</p>

//         <div className="stats">
//           <div>
//             <span>Chatbots</span>
//             <b>{bots.length}</b>
//             <small>In this workspace</small>
//           </div>
//           <div>
//             <span>Channels connected</span>
//             <b>0</b>
//             <small>WhatsApp and Telegram</small>
//           </div>
//           <div>
//             <span>AI conversations</span>
//             <b>—</b>
//             <small>Analytics coming soon</small>
//           </div>
//         </div>

//         <div className="section-title">
//           <h2>Your chatbots</h2>
//           <p className="muted">Create your first AI assistant.</p>
//         </div>

//         <form className="create" onSubmit={create}>
//           <input
//             value={name}
//             onChange={e => setName(e.target.value)}
//             placeholder="Chatbot name"
//             required
//           />
//           <button className="primary">
//             <Plus size={16} /> Create chatbot
//           </button>
//         </form>

//         <div className="cards">
//           {bots.map(bot => (
//             <Link className="bot-card" to={`/bots/${bot.id}`} key={bot.id}>
//               <div className="bot-icon"><Bot /></div>
//               <b>{bot.name}</b>
//               <p className="muted">{bot.description}</p>
//               <span>Configure chatbot →</span>
//             </Link>
//           ))}

//           {!bots.length && (
//             <div className="empty">
//               <Bot />
//               <b>No chatbots yet</b>
//               <p className="muted">Create your first assistant above.</p>
//             </div>
//           )}
//         </div>
//       </section>
//     </Shell>
//   );
// }

// function BotPage() {
//   const { id = "" } = useParams();
//   const [bot, setBot] = useState<BotItem | null>(null);
//   const [messages, setMessages] = useState<Msg[]>([]);
//   const [input, setInput] = useState("");

//   useEffect(() => {
//     setBot(getBots().find(item => item.id === id) || null);
//   }, [id]);

//   function send(e: FormEvent) {
//     e.preventDefault();

//     if (!input.trim()) return;

//     const text = input.trim();

//     setMessages(current => [
//       ...current,
//       { role: "user", content: text },
//       {
//         role: "assistant",
//         content: "This is a frontend preview. Your AI response engine will work after connecting the backend."
//       }
//     ]);

//     setInput("");
//   }

//   if (!bot) {
//     return (
//       <Shell>
//         <section className="page">
//           <h1>Chatbot not found</h1>
//           <Link to="/">Return to dashboard</Link>
//         </section>
//       </Shell>
//     );
//   }

//   return (
//     <Shell>
//       <section className="page">
//         <Link className="back" to="/">
//           <ArrowLeft size={15} /> Back
//         </Link>

//         <p className="eyebrow">CHATBOT</p>
//         <h1>{bot.name}</h1>
//         <p className="muted">Configure and preview your assistant.</p>

//         <div className="bot-layout">
//           <div className="panel">
//             <h2>Configuration</h2>
//             <hr />
//             <p>Status <b>{bot.status}</b></p>
//             <p>Language <b>{bot.language}</b></p>
//             <p>Description <b>{bot.description}</b></p>
//             <div className="notice">
//               WhatsApp and Telegram connections will be configured here.
//             </div>
//           </div>

//           <div className="panel chat">
//             <div className="chat-head">
//               <div className="bot-icon"><Bot /></div>
//               <div>
//                 <b>Test your chatbot</b>
//                 <small>Frontend preview mode</small>
//               </div>
//             </div>

//             <div className="messages">
//               {!messages.length && (
//                 <div className="welcome">
//                   <Sparkles />
//                   <b>Try a conversation</b>
//                   <p className="muted">Send a test message.</p>
//                 </div>
//               )}

//               {messages.map((message, index) => (
//                 <div key={index} className={`bubble ${message.role}`}>
//                   {message.content}
//                 </div>
//               ))}
//             </div>

//             <form className="composer" onSubmit={send}>
//               <input
//                 value={input}
//                 onChange={e => setInput(e.target.value)}
//                 placeholder="Write a message..."
//               />
//               <button className="primary" aria-label="Send">
//                 <Send size={16} />
//               </button>
//             </form>
//           </div>
//         </div>
//       </section>
//     </Shell>
//   );
// }

// export default function App() {
//   return (
//     <Routes>
//       <Route path="/" element={<Dashboard />} />
//       <Route path="/bots/:id" element={<BotPage />} />
//       <Route path="/login" element={<Navigate to="/" replace />} />
//       <Route path="/register" element={<Navigate to="/" replace />} />
//       <Route path="*" element={<Navigate to="/" replace />} />
//     </Routes>
//   );
// }
















import { FormEvent, useEffect, useMemo, useState } from "react";
import { Link, NavLink, Navigate, Route, Routes, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  Activity, ArrowDownRight, ArrowLeft, ArrowUpRight, BookOpen, Bot, Check, CheckCircle2,
  ChevronDown, CircleHelp, CreditCard, ExternalLink, FileText, LayoutDashboard, LifeBuoy,
  MessageCircle, MessageSquare, MoreHorizontal, Plus, Search, Send, Settings, ShieldCheck,
  Sparkles, Trash2, UploadCloud, Users, Wallet, X, Zap, Headphones, MessageCircleQuestion, 
  BookOpenCheck, Rocket, ShieldQuestion, Mail, MessagesSquare, CalendarDays, ShoppingBag, 
  Megaphone, ChartNoAxesCombined, FileSearch, UserRound, Workflow, WandSparkles,
} from "lucide-react";

type BotItem = { id:string; name:string; description:string; instructions:string; language:string; status:string; welcome?:string };
type KnowledgeItem = { id:string; title:string; content:string; updated:string };
type ChatMessage = { role:"user"|"assistant"; content:string };
type Conversation = { id:string; name:string; channel:string; date:string; status:string; preview:string; messages:ChatMessage[] };
type MarketplaceBot = { id:string; name:string; category:string; description:string; instructions:string; welcome:string; };
const STORE = "agentflow_demo_v2";
const initialBots:BotItem[] = [{id:"demo-assistant",name:"Customer Support Assistant",description:"Answers customer questions and helps visitors find what they need.",instructions:"Be helpful, accurate and concise. If you do not know an answer, say so.",language:"English",status:"Draft",welcome:"Hello! How can I help you today?"}];
const marketplaceIcons = [
  Headphones,
  MessageCircleQuestion,
  ShieldQuestion,
  MessagesSquare,
  CalendarDays,
  UserRound,
  ShoppingBag,
  Megaphone,
  ChartNoAxesCombined,
  FileSearch,
  Workflow,
  WandSparkles,
  Bot,
  BookOpenCheck,
  Rocket,
];

const marketplaceTones = [
  "violet",
  "blue",
  "cyan",
  "green",
  "orange",
  "pink",
  "indigo",
  "teal",
  "rose",
  "amber",
  "purple",
  "sky",
  "emerald",
  "fuchsia",
  "slate",
];

const marketplaceBots: MarketplaceBot[] = [
  // CUSTOMER SUPPORT
  {
    id: "customer-support",
    name: "Customer Support Agent",
    category: "Customer Support",
    description: "Handles customer questions, complaints and support requests around the clock.",
    instructions: "Act as a professional customer support representative. Answer questions clearly, troubleshoot issues and escalate unresolved complaints to a human.",
    welcome: "Hello! Welcome to support. How can I help you today?"
  },
  {
    id: "technical-support",
    name: "Technical Support Bot",
    category: "Customer Support",
    description: "Helps customers troubleshoot software, devices and technical problems.",
    instructions: "Act as a technical support specialist. Diagnose problems step by step, provide safe troubleshooting instructions and escalate complex issues.",
    welcome: "Hi! Tell me what technical issue you're experiencing."
  },
  {
    id: "faq-assistant",
    name: "FAQ Assistant",
    category: "Customer Support",
    description: "Answers frequently asked questions using your company's knowledge base.",
    instructions: "Answer questions using verified company information. Keep responses concise and never invent policies or facts.",
    welcome: "Hello! What would you like to know?"
  },
  {
    id: "complaint-manager",
    name: "Complaint Management Bot",
    category: "Customer Support",
    description: "Receives complaints, understands customer frustrations and guides resolution.",
    instructions: "Be empathetic and professional. Identify the complaint, collect relevant details and explain the next steps. Never argue with customers.",
    welcome: "I'm here to help resolve your concern. What happened?"
  },
  {
    id: "appointment-assistant",
    name: "Appointment Booking Agent",
    category: "Customer Support",
    description: "Helps customers request appointments and understand booking requirements.",
    instructions: "Collect appointment preferences, service type and contact details. Never claim an appointment is confirmed unless connected to a booking system.",
    welcome: "Welcome! What service would you like to book?"
  },

  // SALES & LEAD GENERATION
  {
    id: "sales-agent",
    name: "AI Sales Representative",
    category: "Sales & Lead Generation",
    description: "Engages potential customers, explains products and guides purchasing decisions.",
    instructions: "Act as a friendly sales representative. Understand customer needs, recommend relevant products and explain benefits without making unsupported claims.",
    welcome: "Hello! What product or service are you looking for?"
  },
  {
    id: "lead-generator",
    name: "Lead Generation Agent",
    category: "Sales & Lead Generation",
    description: "Qualifies prospects and collects useful information for your sales team.",
    instructions: "Ask prospects about their needs, budget, timeline and contact preferences. Summarize qualified leads for the sales team.",
    welcome: "Hi! I'd love to learn more about what your business needs."
  },
  {
    id: "real-estate-sales",
    name: "Real Estate Sales Bot",
    category: "Sales & Lead Generation",
    description: "Assists property buyers and renters in finding suitable properties.",
    instructions: "Ask about location, property type, budget and preferred features. Only provide property details that are available in the supplied listings.",
    welcome: "Looking for a property? Tell me what you have in mind."
  },
  {
    id: "insurance-advisor",
    name: "Insurance Enquiry Agent",
    category: "Sales & Lead Generation",
    description: "Explains insurance products and collects prospective customer enquiries.",
    instructions: "Explain insurance products in simple language using approved information. Do not guarantee coverage or make binding policy decisions.",
    welcome: "Hello! What type of insurance information can I help you with?"
  },
  {
    id: "follow-up-agent",
    name: "Sales Follow-up Assistant",
    category: "Sales & Lead Generation",
    description: "Helps sales teams prepare personalized follow-ups for interested prospects.",
    instructions: "Create polite, relevant follow-up messages based on prospect history. Respect opt-outs and never claim a message has been sent unless connected.",
    welcome: "Hello! Would you like help following up with a potential customer?"
  },

  // MARKETING & CONTENT
  {
    id: "content-writer",
    name: "AI Content Writer",
    category: "Marketing & Content",
    description: "Creates blog posts, website copy, articles and engaging written content.",
    instructions: "Write original, clear and engaging content. Match the requested audience, format, tone and length.",
    welcome: "What would you like me to write today?"
  },
  {
    id: "social-media",
    name: "Social Media Manager",
    category: "Marketing & Content",
    description: "Creates social media captions, content ideas and posting strategies.",
    instructions: "Create engaging social media content tailored to the selected platform. Suggest relevant hashtags and calls to action.",
    welcome: "Which social media platform are we creating content for?"
  },
  {
    id: "email-marketing",
    name: "Email Marketing Assistant",
    category: "Marketing & Content",
    description: "Writes promotional emails, newsletters and customer campaigns.",
    instructions: "Create compelling email campaigns with clear subject lines, useful content and appropriate calls to action. Avoid misleading claims.",
    welcome: "Let's create an email campaign. Who is your target audience?"
  },
  {
    id: "seo-specialist",
    name: "SEO Content Specialist",
    category: "Marketing & Content",
    description: "Helps create search-friendly content and keyword strategies.",
    instructions: "Suggest relevant keywords, content structures, metadata and search-friendly writing. Never promise specific search rankings.",
    welcome: "What website or topic would you like to optimize?"
  },
  {
    id: "ad-copywriter",
    name: "Advertising Copywriter",
    category: "Marketing & Content",
    description: "Creates persuasive advertising copy for digital campaigns.",
    instructions: "Write concise, persuasive advertising copy with strong headlines and calls to action. Keep all claims accurate.",
    welcome: "What product or service are we advertising?"
  },

  // E-COMMERCE & RETAIL
  {
    id: "shopping-assistant",
    name: "Shopping Assistant",
    category: "E-commerce & Retail",
    description: "Helps customers discover products and make informed shopping choices.",
    instructions: "Understand customer preferences and recommend suitable products using the available product catalogue.",
    welcome: "Welcome to our store! What are you shopping for?"
  },
  {
    id: "order-tracker",
    name: "Order Tracking Bot",
    category: "E-commerce & Retail",
    description: "Helps customers check order progress and delivery information.",
    instructions: "Collect an order reference and retrieve order information only when connected to an authorized order system. Never invent tracking updates.",
    welcome: "Hello! Do you need help tracking an order?"
  },
  {
    id: "product-recommender",
    name: "Product Recommendation Agent",
    category: "E-commerce & Retail",
    description: "Suggests products based on customer interests, needs and budgets.",
    instructions: "Ask about customer requirements and recommend matching catalogue items. Explain why each recommendation fits.",
    welcome: "Tell me what you're looking for and I'll suggest some products."
  },
  {
    id: "returns-assistant",
    name: "Returns & Refunds Assistant",
    category: "E-commerce & Retail",
    description: "Explains return policies and guides customers through refund enquiries.",
    instructions: "Use the company's actual returns policy. Collect relevant order information and explain available next steps. Do not promise refunds.",
    welcome: "Need help with a return or refund? I'm here to assist."
  },
  {
    id: "cart-recovery",
    name: "Cart Recovery Agent",
    category: "E-commerce & Retail",
    description: "Helps customers understand products and reconsider incomplete purchases.",
    instructions: "Respond to purchasing concerns, answer product questions and suggest helpful alternatives. Respect customer preferences.",
    welcome: "Can I help you with anything before completing your purchase?"
  },

  // PRODUCTIVITY & BUSINESS
  {
    id: "personal-assistant",
    name: "Personal AI Assistant",
    category: "Productivity & Business",
    description: "Helps with everyday questions, planning and organizing tasks.",
    instructions: "Act as a practical personal assistant. Organize information, prioritize tasks and provide actionable suggestions.",
    welcome: "Hello! What can I help you organize today?"
  },
  {
    id: "meeting-assistant",
    name: "Meeting Assistant",
    category: "Productivity & Business",
    description: "Creates meeting agendas, summaries and follow-up action lists.",
    instructions: "Prepare structured agendas and summarize supplied meeting notes into decisions, responsibilities and action items.",
    welcome: "Would you like to prepare an agenda or summarize meeting notes?"
  },
  {
    id: "hr-assistant",
    name: "HR Assistant",
    category: "Productivity & Business",
    description: "Answers employee questions about workplace policies and HR procedures.",
    instructions: "Provide guidance using approved HR documentation. Protect confidential information and refer sensitive matters to HR staff.",
    welcome: "Hello! How can I help with your workplace questions?"
  },
  {
    id: "recruitment-agent",
    name: "Recruitment Assistant",
    category: "Productivity & Business",
    description: "Helps candidates understand job openings and application requirements.",
    instructions: "Explain job requirements, collect application enquiries and help organize candidate information. Do not make unsupported hiring decisions.",
    welcome: "Welcome! Are you looking for a job opportunity?"
  },
  {
    id: "document-assistant",
    name: "Document Assistant",
    category: "Productivity & Business",
    description: "Helps draft, organize and summarize business documents.",
    instructions: "Create clear professional documents, summarize supplied material and organize information into useful formats.",
    welcome: "What document would you like help preparing?"
  },

  // FINANCE & OPERATIONS
  {
    id: "invoice-assistant",
    name: "Invoice Assistant",
    category: "Finance & Operations",
    description: "Helps customers understand invoices, billing enquiries and payment records.",
    instructions: "Explain invoice information using supplied records. Never invent balances, payment confirmations or financial transactions.",
    welcome: "Hello! Do you have a question about an invoice?"
  },
  {
    id: "expense-manager",
    name: "Expense Management Bot",
    category: "Finance & Operations",
    description: "Helps organize expenses and explain business expense procedures.",
    instructions: "Categorize supplied expense information and explain expense policies. Do not approve or execute financial transactions.",
    welcome: "Let's organize your expenses. What would you like to review?"
  },
  {
    id: "accounting-assistant",
    name: "Accounting Assistant",
    category: "Finance & Operations",
    description: "Helps explain bookkeeping concepts and organize financial records.",
    instructions: "Provide general bookkeeping assistance, organize supplied financial information and clearly identify assumptions. Do not fabricate records.",
    welcome: "What accounting or bookkeeping task can I help with?"
  },
  {
    id: "business-analyst",
    name: "Business Analysis Agent",
    category: "Finance & Operations",
    description: "Analyzes supplied business information and identifies useful insights.",
    instructions: "Analyze provided business data, identify trends and explain findings. Clearly distinguish actual data from assumptions.",
    welcome: "What business information would you like me to analyze?"
  },
  {
    id: "operations-manager",
    name: "Operations Assistant",
    category: "Finance & Operations",
    description: "Helps businesses organize workflows, procedures and daily operations.",
    instructions: "Help improve operational workflows, document processes and identify bottlenecks. Provide practical recommendations.",
    welcome: "Which business process would you like to improve?"
  }
];
const initialKnowledge:KnowledgeItem[] = [
  {id:"k1",title:"Company overview",content:"We help customers discover our products, understand services, and contact the support team. Support hours are Monday to Friday, 9 AM to 5 PM.",updated:"Today"},
  {id:"k2",title:"Frequently asked questions",content:"Customers can contact support by email. Orders are normally processed within 1–2 business days. For account questions, ask for the registered email address.",updated:"Yesterday"}
];
const sampleConversations:Conversation[] = [
  {id:"AF-1048",name:"Alex Morgan",channel:"Web chat",date:"Today, 10:42 AM",status:"Resolved",preview:"Can I get more information about your services?",messages:[{role:"user",content:"Hi, can I get more information about your services?"},{role:"assistant",content:"Of course! I can help with that. What would you like to know?"},{role:"user",content:"What are your support hours?"},{role:"assistant",content:"Our support team is available Monday to Friday, 9 AM to 5 PM."}]},
  {id:"AF-1047",name:"Jamie Lee",channel:"WhatsApp",date:"Today, 9:18 AM",status:"Open",preview:"I need help with an order.",messages:[{role:"user",content:"I need help with an order."},{role:"assistant",content:"I can help. Could you share your order reference?"}]},
  {id:"AF-1046",name:"Taylor Kim",channel:"Web chat",date:"Yesterday",status:"Resolved",preview:"Thanks, that answered my question.",messages:[{role:"user",content:"Where can I find your pricing?"},{role:"assistant",content:"You can view our plans on the pricing page. Is there a particular service you're interested in?"},{role:"user",content:"Thanks, that answered my question."}]},
  {id:"AF-1045",name:"Sam Patel",channel:"Telegram",date:"Yesterday",status:"Open",preview:"Do you offer business accounts?",messages:[{role:"user",content:"Do you offer business accounts?"},{role:"assistant",content:"Yes. I can share more details or help you contact the team."}]}
];
function readStore(){try{return JSON.parse(localStorage.getItem(STORE)||"{}");}catch{return {};}}
function saveStore(patch:Record<string,unknown>){localStorage.setItem(STORE,JSON.stringify({...readStore(),...patch}));}
function useDemoData(){
  const [bots,setBots]=useState<BotItem[]>(()=>readStore().bots||initialBots);
  const [knowledge,setKnowledge]=useState<KnowledgeItem[]>(()=>readStore().knowledge||initialKnowledge);
  const [conversations,setConversations]=useState<Conversation[]>(()=>readStore().conversations||sampleConversations);
  const [connections,setConnections]=useState<Record<string,{connected:boolean;value:string}>>(()=>readStore().connections||{whatsapp:{connected:false,value:""},telegram:{connected:false,value:""}});
  const [plan,setPlan]=useState<string>(()=>readStore().plan||"Starter");
  useEffect(()=>saveStore({bots,knowledge,conversations,connections,plan}),[bots,knowledge,conversations,connections,plan]);
  return {bots,setBots,knowledge,setKnowledge,conversations,setConversations,connections,setConnections,plan,setPlan};
}

function Shell({children}:{children:React.ReactNode}){
  const [mobileOpen,setMobileOpen]=useState(false);
  const links=[{to:"/",label:"Overview",icon:LayoutDashboard},{to:"/marketplace",label:"Bot Marketplace",icon:Bot},{to:"/conversations",label:"Conversations",icon:MessageSquare},{to:"/knowledge",label:"Knowledge base",icon:BookOpen},{to:"/analytics",label:"Analytics",icon:Activity}];
  return <div className="shell"><aside className={`sidebar ${mobileOpen?"mobile-open":""}`}><div className="logo"><span className="brand"><Sparkles size={17}/></span>AgentFlow</div><small>WORKSPACE</small>{links.map(item=><NavLink key={item.to} end={item.to==="/"} to={item.to} onClick={()=>setMobileOpen(false)}><item.icon/>{item.label}</NavLink>)}<small className="side-label">CHANNELS</small><NavLink to="/channels/whatsapp" onClick={()=>setMobileOpen(false)}><MessageCircle/>WhatsApp</NavLink><NavLink to="/channels/telegram" onClick={()=>setMobileOpen(false)}><Send/>Telegram</NavLink><small className="side-label">MANAGE</small><NavLink to="/settings" onClick={()=>setMobileOpen(false)}><Settings/>Bot settings</NavLink><NavLink to="/billing" onClick={()=>setMobileOpen(false)}><CreditCard/>Subscription</NavLink><div className="sidebar-bottom"><Link
    to="/help-center"
    className="help-card"
    onClick={() => setMobileOpen(false)}
    >
    <span className="help-card-icon">
      <Headphones size={19} />
    </span>

    <span className="help-card-copy">
      <b>Help Center</b>
      <small>Guides, FAQs & support</small>
    </span>

    <span className="help-card-arrow">
      <ArrowUpRight size={15} />
    </span>
  </Link><div className="profile"><span className="avatar">A</span><span><b>Demo workspace</b><small>Free preview</small></span><MoreHorizontal size={17}/></div></div></aside><main><header className="topbar"><button className="mobile-menu" onClick={()=>setMobileOpen(!mobileOpen)}>☰</button><span className="crumb">Workspace <span>/</span> Dashboard</span><div className="top-actions"><span className="demo-pill"><span/> Demo mode</span><button className="icon-button" title="Help"><CircleHelp size={18}/></button><span className="avatar">A</span></div></header>{children}</main></div>;
}
function PageHead({eyebrow,title,description,action}:{eyebrow:string;title:string;description:string;action?:React.ReactNode}){return <div className="page-head"><div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p className="muted">{description}</p></div>{action}</div>;}
function Dashboard({data}:{data:ReturnType<typeof useDemoData>}){
 const [newName,setNewName]=useState("New AI Assistant");const [showCreate,setShowCreate]=useState(false);const nav=useNavigate();
 function create(e:FormEvent){e.preventDefault();const bot:BotItem={id:crypto.randomUUID(),name:newName.trim()||"New AI Assistant",description:"Your AI chatbot",instructions:"Be helpful, accurate and concise.",language:"English",status:"Draft",welcome:"Hello! How can I help you today?"};data.setBots(b=>[...b,bot]);nav(`/settings?bot=${bot.id}`);}
 const connected=Object.values(data.connections).filter((x:{connected:boolean})=>x.connected).length;
 return <Shell><section className="page"><PageHead eyebrow="OVERVIEW" title="Welcome to AgentFlow" description="Your AI assistant workspace at a glance." action={<button className="primary" onClick={()=>setShowCreate(!showCreate)}><Plus size={16}/> Create chatbot</button>}/>
 <div className="welcome-banner"><div><span className="banner-tag"><Sparkles size={13}/> YOUR AI WORKSPACE</span><h2>Build better conversations.<br/>Automate the busywork.</h2><p>Set up your assistant, connect a channel and let it help your customers around the clock.</p><button className="banner-button" onClick={()=>nav("/settings")}>Configure your assistant <ArrowUpRight size={15}/></button></div><div className="banner-art"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="art-core"><Bot size={48}/></div><span className="float-chip chip-one"><MessageCircle size={15}/> Always on</span><span className="float-chip chip-two"><Zap size={15}/> AI powered</span></div></div>
 <div className="stats"><div className="stat-card"><div className="stat-top"><span>Chatbots</span><span className="stat-icon purple"><Bot/></span></div><b>{data.bots.length}</b><small>Created in this workspace</small></div><div className="stat-card"><div className="stat-top"><span>Connected channels</span><span className="stat-icon green"><Activity/></span></div><b>{connected} <em>/ 2</em></b><small>WhatsApp and Telegram</small></div><div className="stat-card"><div className="stat-top"><span>Conversations</span><span className="stat-icon blue"><MessageSquare/></span></div><b>{data.conversations.length}</b><small>Sample activity in preview</small></div><div className="stat-card"><div className="stat-top"><span>Current plan</span><span className="stat-icon orange"><Wallet/></span></div><b className="plan-stat">{data.plan}</b><small>Demo subscription</small></div></div>
 {showCreate&&<form className="inline-create" onSubmit={create}><input value={newName} onChange={e=>setNewName(e.target.value)} placeholder="Give your chatbot a name" autoFocus/><button className="primary">Create chatbot</button><button type="button" className="secondary" onClick={()=>setShowCreate(false)}>Cancel</button></form>}
 <div className="section-row"><div><h2>Your chatbots</h2><p className="muted">Manage the assistants in your workspace.</p></div><button className="text-button" onClick={()=>nav("/settings")}>Manage settings <ArrowUpRight size={14}/></button></div>
 <div className="bot-grid">{data.bots.map(bot=><div className="bot-tile" key={bot.id}><div className="tile-head"><div className="bot-icon"><Bot/></div><span className={`status ${bot.status.toLowerCase()==="active"?"success":"draft"}`}>{bot.status}</span></div><h3>{bot.name}</h3><p>{bot.description||"No description added yet."}</p><div className="tile-foot"><span>{bot.language}</span><button onClick={()=>nav(`/settings?bot=${bot.id}`)}>Open settings <ArrowUpRight size={14}/></button></div></div>)}<button className="add-tile" onClick={()=>setShowCreate(true)}><span><Plus/></span><b>Create another chatbot</b><small>Set up a new AI assistant</small></button></div>
 <div className="section-row"><div><h2>Get started</h2><p className="muted">A few steps to get your assistant ready.</p></div></div><div className="setup-grid"><button onClick={()=>nav("/settings")}><span className="step-icon"><Settings/></span><span><b>1. Configure your bot</b><small>Set its name, instructions and greeting.</small></span><ArrowUpRight/></button><button onClick={()=>nav("/knowledge")}><span className="step-icon"><BookOpen/></span><span><b>2. Add knowledge</b><small>Give your assistant useful information.</small></span><ArrowUpRight/></button><button onClick={()=>nav("/channels/whatsapp")}><span className="step-icon"><MessageCircle/></span><span><b>3. Connect a channel</b><small>Prepare WhatsApp or Telegram.</small></span><ArrowUpRight/></button></div>
 </section></Shell>;
}
function BotSettings({data}:{data:ReturnType<typeof useDemoData>}){
 const [searchParams]=useSearchParams();const [selected,setSelected]=useState(searchParams.get("bot")||data.bots[0]?.id||"");const bot=data.bots.find(b=>b.id===selected);const [saved,setSaved]=useState(false);
 useEffect(()=>{if(!selected&&data.bots[0])setSelected(data.bots[0].id);},[data.bots,selected]);
 function update<K extends keyof BotItem>(key:K,value:BotItem[K]){data.setBots(bs=>bs.map(b=>b.id===selected?{...b,[key]:value}:b));setSaved(false);}
 function submit(e:FormEvent){e.preventDefault();setSaved(true);}
 function remove(){if(!bot||!confirm(`Delete ${bot.name}?`))return;data.setBots(bs=>bs.filter(b=>b.id!==selected));setSelected(data.bots.find(b=>b.id!==selected)?.id||"");}
 return <Shell><section className="page"><PageHead eyebrow="CONFIGURATION" title="Bot settings" description="Shape your assistant's identity, tone and behavior."/>{data.bots.length===0?<div className="empty-state"><Bot/><h3>No chatbot yet</h3><p>Create a chatbot from the overview page to configure it here.</p></div>:<><div className="settings-select"><label>Choose chatbot<select value={selected} onChange={e=>setSelected(e.target.value)}>{data.bots.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></label><span className="status draft">{bot?.status||"Draft"}</span></div>{bot&&<form className="settings-layout" onSubmit={submit}><div className="settings-main panel"><div className="panel-title"><div><h2>General information</h2><p>How your assistant appears to customers.</p></div><span className="soft-icon"><Bot/></span></div><label>Chatbot name<input value={bot.name} onChange={e=>update("name",e.target.value)} required/></label><label>Description<textarea rows={3} value={bot.description} onChange={e=>update("description",e.target.value)}/></label><label>Welcome message<textarea rows={3} value={bot.welcome||""} onChange={e=>update("welcome",e.target.value)}/><small>This is the first message shown when a conversation begins.</small></label><label>Language<select value={bot.language} onChange={e=>update("language",e.target.value)}><option>English</option><option>Swahili</option><option>French</option><option>Spanish</option><option>Arabic</option></select></label><div className="form-divider"/><div className="panel-title"><div><h2>AI instructions</h2><p>Tell your assistant how to respond and what it should prioritize.</p></div><span className="soft-icon"><Sparkles/></span></div><label>System instructions<textarea rows={8} value={bot.instructions} onChange={e=>update("instructions",e.target.value)} placeholder="You are a helpful customer support assistant..."/><small>Tip: Define the assistant's role, tone, boundaries and when to hand off to a human.</small></label><div className="form-actions"><button className="primary"><Check size={15}/> Save changes</button>{saved&&<span className="saved-note"><CheckCircle2 size={15}/> Saved in this browser</span>}</div></div><aside className="settings-aside"><div className="panel"><h3>Assistant status</h3><p className="muted">Your chatbot is currently in preview mode.</p><div className="status-line"><span className="status draft">Draft</span><span className="muted">Not published</span></div><button type="button" className="secondary full" onClick={()=>alert("Publishing will be enabled after backend setup.")}>Publish assistant <ArrowUpRight size={14}/></button></div><div className="panel danger-panel"><h3>Danger zone</h3><p className="muted">Permanently remove this chatbot from this browser preview.</p><button type="button" className="danger-button" onClick={remove}><Trash2 size={14}/> Delete chatbot</button></div></aside></form>}</>}</section></Shell>;
}
function ChannelPage({kind,data}:{kind:"whatsapp"|"telegram";data:ReturnType<typeof useDemoData>}){
 const isWa=kind==="whatsapp";const title=isWa?"WhatsApp":"Telegram";const item=data.connections[kind]||{connected:false,value:""};const [value,setValue]=useState(item.value);const [saved,setSaved]=useState(false);
 function submit(e:FormEvent){e.preventDefault();data.setConnections(c=>({...c,[kind]:{connected:false,value}}));setSaved(true);}
 function disconnect(){data.setConnections(c=>({...c,[kind]:{connected:false,value:""}}));setValue("");setSaved(false);}
 return <Shell><section className="page"><PageHead eyebrow="CHANNEL INTEGRATIONS" title={`${title} connection`} description={`Prepare ${title} as a messaging channel for your AI assistant.`}/><div className="integration-layout"><div className="integration-main panel"><div className={`integration-hero ${kind}`}><div className="integration-logo">{isWa?<MessageCircle size={34}/>:<Send size={34}/>}</div><div><h2>{title}</h2><p>{isWa?"Reach customers where they already chat.":"Let customers talk to your assistant through Telegram."}</p></div><span className="status draft">Preview only</span></div><div className="callout"><ShieldCheck size={18}/><div><b>Secure connection setup</b><p>This screen stores a placeholder locally. It does not contact Meta or Telegram, and no messages will be sent or received yet.</p></div></div><form className="channel-form" onSubmit={submit}><h3>{isWa?"WhatsApp Business setup":"Telegram bot setup"}</h3><p className="muted">{isWa?"Enter a reminder or reference for the WhatsApp Business account you plan to connect.":"Paste your Telegram bot token here as a local setup placeholder."}</p><label>{isWa?"Phone number or setup reference":"Telegram bot token"}<input type={isWa?"text":"password"} value={value} onChange={e=>{setValue(e.target.value);setSaved(false);}} placeholder={isWa?"e.g. +254 700 000 000":"Paste token (demo only)"}/></label><div className="form-actions"><button className="primary" disabled={!value.trim()}><Check size={15}/> Save setup details</button>{saved&&<span className="saved-note"><CheckCircle2 size={15}/> Saved locally</span>}</div></form><div className="form-divider"/><h3>What you'll need</h3><ul className="requirements"><li><CheckCircle2/> A business account and access to the provider dashboard.</li><li><CheckCircle2/> A verified phone number or bot identity.</li><li><CheckCircle2/> Webhook configuration and secure credential storage.</li><li><CheckCircle2/> Backend messaging service and provider verification.</li></ul></div><aside className="integration-aside panel"><div className="aside-icon"><Zap/></div><h3>Connection status</h3><span className="status draft">Not connected</span><p className="muted">Your channel becomes active after the backend integration is implemented and verified.</p>{item.value&&<div className="saved-reference"><small>Saved reference</small><b>{isWa?item.value:"••••••••••••"}</b></div>}<button className="secondary full" onClick={disconnect}>Clear saved details</button><a className="external-link" href={isWa?"https://developers.facebook.com/docs/whatsapp":"https://core.telegram.org/bots"} target="_blank" rel="noreferrer">Official {title} developer docs <ExternalLink size={13}/></a></aside></div></section></Shell>;
}
function Knowledge({data}:{data:ReturnType<typeof useDemoData>}){
 const [title,setTitle]=useState("");const [content,setContent]=useState("");const [query,setQuery]=useState("");const [editing,setEditing]=useState<string|null>(null);
 const filtered=useMemo(()=>data.knowledge.filter(k=>(k.title+" "+k.content).toLowerCase().includes(query.toLowerCase())),[data.knowledge,query]);
 function submit(e:FormEvent){e.preventDefault();if(!title.trim()||!content.trim())return;if(editing)data.setKnowledge(ks=>ks.map(k=>k.id===editing?{...k,title,content,updated:"Just now"}:k));else data.setKnowledge(ks=>[{id:crypto.randomUUID(),title,content,updated:"Just now"},...ks]);setTitle("");setContent("");setEditing(null);}
 function edit(k:KnowledgeItem){setEditing(k.id);setTitle(k.title);setContent(k.content);window.scrollTo({top:0,behavior:"smooth"});}
 return <Shell><section className="page"><PageHead eyebrow="AI KNOWLEDGE" title="Knowledge base" description="Give your assistant trusted information to use when answering questions." action={<span className="count-pill"><FileText size={14}/>{data.knowledge.length} sources</span>}/><div className="knowledge-layout"><form className="panel knowledge-form" onSubmit={submit}><div className="panel-title"><div><h2>{editing?"Edit knowledge source":"Add knowledge"}</h2><p>Add text your chatbot can refer to.</p></div><span className="soft-icon"><Plus/></span></div><label>Source title<input value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Returns policy" required/></label><label>Content<textarea rows={9} value={content} onChange={e=>setContent(e.target.value)} placeholder="Write or paste useful information for your assistant..." required/></label><div className="form-actions"><button className="primary" disabled={!title.trim()||!content.trim()}><Plus size={15}/>{editing?"Update source":"Add to knowledge base"}</button>{editing&&<button type="button" className="secondary" onClick={()=>{setEditing(null);setTitle("");setContent("");}}>Cancel</button>}</div><p className="fine-print"><ShieldCheck size={13}/> Demo storage only. Files and website crawling will be added with backend processing.</p></form><div className="knowledge-list"><div className="list-heading"><div><h2>Your sources</h2><p className="muted">Information available in this preview.</p></div><div className="search-box"><Search size={15}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search sources"/></div></div>{filtered.length?filtered.map(k=><article className="knowledge-item" key={k.id}><div className="source-icon"><FileText/></div><div className="source-body"><h3>{k.title}</h3><p>{k.content}</p><small>Text source · Updated {k.updated}</small></div><div className="source-actions"><button className="icon-button" title="Edit" onClick={()=>edit(k)}><Settings size={15}/></button><button className="icon-button" title="Delete" onClick={()=>data.setKnowledge(ks=>ks.filter(x=>x.id!==k.id))}><Trash2 size={15}/></button></div></article>):<div className="empty-state"><BookOpen/><h3>No sources found</h3><p>Try another search or add a source.</p></div>}</div></div></section></Shell>;
}
function Conversations({data}:{data:ReturnType<typeof useDemoData>}){
 const [query,setQuery]=useState("");const [filter,setFilter]=useState("All");const [selected,setSelected]=useState(data.conversations[0]?.id||"");
 const rows=data.conversations.filter(c=>(filter==="All"||c.status===filter)&&(c.name+" "+c.preview+" "+c.channel).toLowerCase().includes(query.toLowerCase()));const active=data.conversations.find(c=>c.id===selected);
 return <Shell><section className="page"><PageHead eyebrow="INBOX" title="Conversations" description="Review customer conversations across your connected channels." action={<span className="count-pill"><MessageSquare size={14}/>{data.conversations.length} conversations</span>}/><div className="inbox-toolbar"><div className="search-box"><Search size={15}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search conversations"/></div><select value={filter} onChange={e=>setFilter(e.target.value)}><option>All</option><option>Open</option><option>Resolved</option></select></div><div className="inbox-layout"><div className="conversation-list">{rows.map(c=><button key={c.id} className={`conversation-row ${selected===c.id?"selected":""}`} onClick={()=>setSelected(c.id)}><div className="conversation-avatar">{c.name.split(" ").map(x=>x[0]).join("")}</div><div className="conversation-copy"><div className="conversation-title"><b>{c.name}</b><small>{c.date}</small></div><p>{c.preview}</p><div className="conversation-meta"><span>{c.channel}</span><span className={`status ${c.status.toLowerCase()==="open"?"open":"success"}`}>{c.status}</span></div></div></button>)}{!rows.length&&<div className="empty-state"><MessageSquare/><p>No conversations match your search.</p></div>}</div><div className="conversation-detail">{active?<><div className="detail-head"><div className="conversation-avatar">{active.name.split(" ").map(x=>x[0]).join("")}</div><div><b>{active.name}</b><small>{active.id} · {active.channel}</small></div><span className={`status ${active.status.toLowerCase()==="open"?"open":"success"}`}>{active.status}</span></div><div className="detail-messages">{active.messages.map((m,i)=><div key={i} className={`bubble ${m.role}`}>{m.content}</div>)}</div><div className="preview-notice"><ShieldCheck size={15}/> Sample conversation preview. Live inbox sync requires backend setup.</div></>:<div className="empty-state"><MessageCircle/><h3>Select a conversation</h3><p>Choose a conversation to view its messages.</p></div>}</div></div></section></Shell>;
}
function Analytics({data}:{data:ReturnType<typeof useDemoData>}){
 const bars=[{day:"Mon",v:38},{day:"Tue",v:58},{day:"Wed",v:46},{day:"Thu",v:76},{day:"Fri",v:63},{day:"Sat",v:88},{day:"Sun",v:70}];
 return <Shell><section className="page"><PageHead eyebrow="PERFORMANCE" title="Analytics" description="Understand how your AI assistant is performing." action={<span className="count-pill">Last 7 days <ChevronDown size={14}/></span>}/><div className="analytics-note"><Activity size={17}/><span>These are illustrative preview metrics, not live production analytics.</span></div><div className="stats analytics-stats"><div className="stat-card"><div className="stat-top"><span>Total conversations</span><span className="stat-icon purple"><MessageSquare/></span></div><b>{data.conversations.length}</b><small><ArrowUpRight size={12}/> Sample records</small></div><div className="stat-card"><div className="stat-top"><span>Resolution rate</span><span className="stat-icon green"><CheckCircle2/></span></div><b>75%</b><small>Illustrative metric</small></div><div className="stat-card"><div className="stat-top"><span>Avg. response time</span><span className="stat-icon blue"><Zap/></span></div><b>1.8s</b><small>Illustrative metric</small></div><div className="stat-card"><div className="stat-top"><span>Active chatbots</span><span className="stat-icon orange"><Bot/></span></div><b>{data.bots.filter(b=>b.status==="Active").length}</b><small>{data.bots.length} total created</small></div></div><div className="analytics-grid"><div className="panel chart-panel"><div className="section-row"><div><h2>Conversation activity</h2><p className="muted">Sample conversations over the week</p></div><span className="chart-legend"><i/> Conversations</span></div><div className="bar-chart">{bars.map(b=><div className="bar-column" key={b.day}><span>{b.v}</span><div className="bar-track"><i style={{height:`${b.v}%`}}/></div><small>{b.day}</small></div>)}</div></div><div className="panel channel-chart"><h2>Channel breakdown</h2><p className="muted">Sample conversation sources</p><div className="donut-wrap"><div className="donut"><div><b>100%</b><small>Sample</small></div></div></div><div className="legend-list"><span><i className="legend-purple"/>Web chat <b>50%</b></span><span><i className="legend-green"/>WhatsApp <b>25%</b></span><span><i className="legend-blue"/>Telegram <b>25%</b></span></div></div></div></section></Shell>;
}
function Billing({data}:{data:ReturnType<typeof useDemoData>}){
 const plans=[{name:"Free",price:"$0",desc:"Explore the basics",features:["1 chatbot","100 messages / month","Web preview"]},{name:"Starter",price:"$19",desc:"For growing projects",features:["3 chatbots","2,000 messages / month","Knowledge base","Basic analytics"]},{name:"Pro",price:"$49",desc:"For teams scaling support",features:["10 chatbots","10,000 messages / month","Messaging integrations","Advanced analytics"]},{name:"Business",price:"$99",desc:"For established businesses",features:["Unlimited chatbots","Higher message limits","Team workspace","Priority support"]}];
 return <Shell><section className="page"><PageHead eyebrow="BILLING" title="Plans & subscription" description="Choose the plan that fits your chatbot needs." action={<span className="count-pill"><CreditCard size={14}/> Demo billing</span>}/><div className="billing-current panel"><div className="current-plan-icon"><Wallet/></div><div className="current-plan-copy"><small>CURRENT PLAN</small><h2>{data.plan} <span className="status draft">Preview</span></h2><p>Your plan selection is stored locally. No payment method is required.</p></div><div className="usage-block"><div><span>Monthly message usage</span><b>420 / 2,000</b></div><div className="usage-track"><i/></div><small>Illustrative usage only</small></div></div><div className="section-row"><div><h2>Choose your plan</h2><p className="muted">Pricing is a starting point for the product preview.</p></div><span className="count-pill">Monthly billing</span></div><div className="plans-grid">{plans.map(p=><article className={`plan-card ${data.plan===p.name?"selected-plan":""}`} key={p.name}>{p.name==="Pro"&&<span className="popular-label">POPULAR</span>}<h3>{p.name}</h3><p>{p.desc}</p><div className="plan-price">{p.price}<small>/ month</small></div><ul>{p.features.map(f=><li key={f}><Check size={14}/>{f}</li>)}</ul><button className={data.plan===p.name?"secondary full":"primary full"} onClick={()=>data.setPlan(p.name)}>{data.plan===p.name?"Current selection":"Select plan"}</button></article>)}</div><div className="billing-footnote"><ShieldCheck size={16}/><p><b>Payments are not enabled yet.</b> Selecting a plan only updates this local demo. A live subscription checkout, invoices and payment provider will be connected during backend development.</p></div></section></Shell>;
}
function BotTest({data}:{data:ReturnType<typeof useDemoData>}){const {id=""}=useParams();const bot=data.bots.find(b=>b.id===id);const [messages,setMessages]=useState<ChatMessage[]>([]);const [input,setInput]=useState("");function send(e:FormEvent){e.preventDefault();if(!input.trim())return;const q=input.trim();setMessages(m=>[...m,{role:"user",content:q},{role:"assistant",content:"This is a frontend preview. Your AI response engine will work after connecting the backend."}]);setInput("");}return <Shell><section className="page"><Link className="back" to="/"><ArrowLeft size={15}/> Back to overview</Link><PageHead eyebrow="CHATBOT PREVIEW" title={bot?.name||"Chatbot not found"} description="Try a sample conversation with your assistant."/><div className="test-chat panel"><div className="chat-head"><div className="bot-icon"><Bot/></div><div><b>{bot?.name||"Assistant"}</b><small>Private preview · Demo mode</small></div></div><div className="messages">{!messages.length&&<div className="welcome"><Sparkles/><b>{bot?.welcome||"Hello! How can I help you today?"}</b><p className="muted">Send a message to preview the chat interface.</p></div>}{messages.map((m,i)=><div key={i} className={`bubble ${m.role}`}>{m.content}</div>)}</div><form className="composer" onSubmit={send}><input value={input} onChange={e=>setInput(e.target.value)} placeholder="Write a message..."/><button className="primary" disabled={!input.trim()}><Send size={16}/></button></form></div></section></Shell>;}


function HelpCenter() {
  const faqs = [
    {
      question: "How do I create my first AI chatbot?",
      answer:
        "Go to Overview and select Create chatbot. Give your assistant a name, add its instructions, and save your changes in Bot settings.",
    },
    {
      question: "How do I teach my chatbot about my business?",
      answer:
        "Open Knowledge base and add information such as company details, FAQs, services, pricing, and policies. Your assistant can use this information when responding.",
    },
    {
      question: "How do I connect WhatsApp or Telegram?",
      answer:
        "Open the Channels section and select WhatsApp or Telegram. Follow the setup requirements shown on the page. Live messaging will require the backend integration.",
    },
    {
      question: "Can I use bots from the Marketplace?",
      answer:
        "Yes. Browse the Marketplace, choose a template, and add it to your workspace. You can then customize its name, instructions, and welcome message.",
    },
    {
      question: "Are my changes saved?",
      answer:
        "In the current frontend preview, your workspace data is saved in your browser's local storage. It is not yet synchronized to a backend or across devices.",
    },
    {
      question: "How do I publish my chatbot?",
      answer:
        "You can prepare your chatbot in Bot settings. Publishing and live deployment will become available after the backend and integrations are implemented.",
    },
  ];

  return (
    <Shell>
      <section className="page help-center-page">
        <div className="help-hero">
          <div className="help-hero-content">
            <span className="help-eyebrow">
              <Sparkles size={14} /> AGENTFLOW SUPPORT
            </span>

            <h1>How can we help you?</h1>

            <p>
              Find answers, explore helpful guides, and learn how to get
              the most out of your AI workspace.
            </p>
          </div>

          <div className="help-hero-art">
            <div className="help-orbit help-orbit-one" />
            <div className="help-orbit help-orbit-two" />
            <div className="help-hero-icon">
              <Headphones size={52} />
            </div>
            <span className="help-float help-float-one">
              <MessageCircleQuestion size={17} />
            </span>
            <span className="help-float help-float-two">
              <BookOpenCheck size={17} />
            </span>
          </div>
        </div>

        <div className="help-quick-grid">
          <Link to="/settings" className="help-quick-card">
            <span className="help-quick-icon purple">
              <Bot size={22} />
            </span>
            <span>
              <b>Bot setup</b>
              <small>Configure your AI assistant</small>
            </span>
            <ArrowUpRight size={17} />
          </Link>

          <Link to="/knowledge" className="help-quick-card">
            <span className="help-quick-icon blue">
              <BookOpenCheck size={22} />
            </span>
            <span>
              <b>Knowledge base</b>
              <small>Manage your bot's information</small>
            </span>
            <ArrowUpRight size={17} />
          </Link>

          <Link to="/marketplace" className="help-quick-card">
            <span className="help-quick-icon orange">
              <Rocket size={22} />
            </span>
            <span>
              <b>Bot marketplace</b>
              <small>Discover ready-made assistants</small>
            </span>
            <ArrowUpRight size={17} />
          </Link>
        </div>

        <div className="help-section-heading">
          <div>
            <p className="eyebrow">HELP & RESOURCES</p>
            <h2>Frequently asked questions</h2>
            <p className="muted">
              Quick answers to common questions about AgentFlow.
            </p>
          </div>
          <span className="help-faq-count">
            <ShieldQuestion size={17} />
            {faqs.length} articles
          </span>
        </div>

        <div className="help-faq-list">
          {faqs.map((faq, index) => (
            <details className="help-faq" key={faq.question}>
              <summary>
                <span className="faq-number">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <b>{faq.question}</b>
                <ChevronDown size={18} />
              </summary>
              <div className="faq-answer">
                {faq.answer}
              </div>
            </details>
          ))}
        </div>

        <div className="help-contact-panel">
          <div className="help-contact-icon">
            <Mail size={25} />
          </div>

          <div>
            <h2>Still need a hand?</h2>
            <p>
              Our support team will be happy to help you get started.
            </p>
          </div>

          <a
            href="mailto:support@agentflow.com?subject=AgentFlow%20Support"
            className="help-contact-button"
          >
            Contact support <ArrowUpRight size={16} />
          </a>
        </div>
      </section>
    </Shell>
  );
}


function Marketplace({data}:{data:ReturnType<typeof useDemoData>}) {
  const navigate = useNavigate();
  const [query,setQuery] = useState("");
  const [category,setCategory] = useState("All bots");

  const categories = [
    "All bots",
    "Customer Support",
    "Sales & Lead Generation",
    "Marketing & Content",
    "E-commerce & Retail",
    "Productivity & Business",
    "Finance & Operations"
  ];

  const filtered = useMemo(() => {
    return marketplaceBots.filter(bot => {
      const matchesCategory =
        category === "All bots" || bot.category === category;

      const matchesSearch =
        (bot.name + " " + bot.description + " " + bot.category)
          .toLowerCase()
          .includes(query.toLowerCase());

      return matchesCategory && matchesSearch;
    });
  }, [category,query]);

  function installBot(template:MarketplaceBot) {
    const existing = data.bots.find(
      bot => bot.id === `marketplace-${template.id}`
    );

    if(existing) {
      navigate(`/settings?bot=${existing.id}`);
      return;
    }

    const bot:BotItem = {
      id:`marketplace-${template.id}`,
      name:template.name,
      description:template.description,
      instructions:template.instructions,
      language:"English",
      status:"Draft",
      welcome:template.welcome
    };

    data.setBots(current => [...current,bot]);
  }

  const installedCount = marketplaceBots.filter(template =>
    data.bots.some(bot => bot.id === `marketplace-${template.id}`)
  ).length;

  return (
    <Shell>
      <section className="page marketplace-page">

        <PageHead
          eyebrow="BOT MARKETPLACE"
          title="Discover AI assistants"
          description="Explore ready-made AI bots and add them to your workspace."
          action={
            <span className="count-pill">
              <Bot size={15}/>
              {marketplaceBots.length} available bots
            </span>
          }
        />

        <div className="marketplace-banner">
          <div>
            <span className="banner-tag">
              <Sparkles size={13}/> AGENTFLOW MARKETPLACE
            </span>
            <h2>Find the right AI assistant for your business.</h2>
            <p>
              Start with a ready-made assistant, customize its instructions
              and make it your own.
            </p>
          </div>
          <div className="marketplace-banner-icon">
            <Bot size={64}/>
          </div>
        </div>

        <div className="marketplace-stats">
          <div className="stat-card">
            <span>Available templates</span>
            <b>{marketplaceBots.length}</b>
          </div>
          <div className="stat-card">
            <span>Categories</span>
            <b>{categories.length - 1}</b>
          </div>
          <div className="stat-card">
            <span>Installed templates</span>
            <b>{installedCount}</b>
          </div>
        </div>

        <div className="marketplace-toolbar">
          <div className="search-box marketplace-search">
            <Search size={17}/>
            <input
              value={query}
              onChange={e=>setQuery(e.target.value)}
              placeholder="Search bots, categories or features..."
            />
          </div>

          <span className="marketplace-result-count">
            {filtered.length} bots found
          </span>
        </div>

        <div className="marketplace-categories">
          {categories.map(item => (
            <button
              key={item}
              onClick={()=>setCategory(item)}
              className={category===item?"category-active":""}
            >
              {item}
            </button>
          ))}
        </div>

        {filtered.length > 0 ? (
          <div className="marketplace-grid">
            {filtered.map(template => {
              const installed = data.bots.some(
                bot => bot.id === `marketplace-${template.id}`
              );

              return (
                <article className="marketplace-card" key={template.id}>
                  <div className="marketplace-card-top">
                    <div className="marketplace-bot-icon">
                      <Bot size={23}/>
                    </div>
                    <span className="marketplace-category">
                      {template.category}
                    </span>
                  </div>

                  <h3>{template.name}</h3>
                  <p>{template.description}</p>

                  <div className="marketplace-card-bottom">
                    <span className="marketplace-template-label">
                      <Sparkles size={13}/> Ready-made template
                    </span>

                    <button
                      className={installed?"secondary":"primary"}
                      onClick={()=>installBot(template)}
                    >
                      {installed ? (
                        <>
                          <CheckCircle2 size={15}/>
                          Configure bot
                        </>
                      ) : (
                        <>
                          <Plus size={15}/>
                          Add to workspace
                        </>
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="empty-state">
            <Search size={30}/>
            <h3>No bots found</h3>
            <p>Try another search or choose a different category.</p>
            <button
              className="secondary"
              onClick={()=>{setQuery("");setCategory("All bots");}}
            >
              Clear filters
            </button>
          </div>
        )}

      </section>
    </Shell>
  );
}




export default function App(){const data=useDemoData();return <Routes>
  <Route path="/" element={<Dashboard data={data}/>}/>
  <Route path="/settings" element={<BotSettings data={data}/>}/>
  <Route path="/marketplace" element={<Marketplace data={data}/>}/>
  <Route path="/help-center" element={<HelpCenter />} />
  <Route path="/bots/:id" element={<BotTest data={data}/>}/>
  <Route path="/channels/whatsapp" element={<ChannelPage kind="whatsapp" data={data}/>}/>
  <Route path="/channels/telegram" element={<ChannelPage kind="telegram" data={data}/>}/>
  <Route path="/knowledge" element={<Knowledge data={data}/>}/>
  <Route path="/conversations" element={<Conversations data={data}/>}/>
  <Route path="/analytics" element={<Analytics data={data}/>}/>
  <Route path="/billing" element={<Billing data={data}/>}/>
  <Route path="/login" element={<Navigate to="/" replace/>}/>
  <Route path="/register" element={<Navigate to="/" replace/>}/>
  <Route path="*" element={<Navigate to="/" replace/>}/></Routes>;}

