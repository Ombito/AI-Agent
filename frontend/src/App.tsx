import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, Navigate, Route, Routes, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  Activity,
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  BookOpenCheck,
  Bot,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleHelp,
  CreditCard,
  ExternalLink,
  FileText,
  FileImage,
  Headphones,
  LayoutDashboard,
  Mail,
  MessageCircle,
  MessageCircleQuestion,
  MessageSquare,
  MessagesSquare,
  MoreHorizontal,
  Plus,
  Rocket,
  Search,
  Send,
  Settings,
  ShieldCheck,
  ShieldQuestion,
  Sparkles,
  Trash2,
  Users,
  Wallet,
  Zap,
  CalendarDays,
  Target,
  UserRound,
  BriefcaseBusiness,
  PenTool,
  Megaphone,
  ShoppingBag,
  Truck,
  PackageCheck,
  RefreshCcw,
  ShoppingCart,
  Receipt,
  Calculator,
  Workflow,
  Gamepad2,
  Upload
} from "lucide-react";
import "./styles.css";
import { api, token, BotRecord, MarketplaceBotRecord, KnowledgeRecord, ConversationRecord, ConversationDetail, ChannelRecord, User } from "./api";

type BotItem = { id:string; name:string; description:string; instructions:string; language:string; status:"Draft"|"Active"|"Paused"; welcome?:string; marketplace_template_id?:string|null; marketplace_image_url?:string|null };
type MarketplaceBot = { id:string; name:string; category:string; description:string; instructions:string; welcome:string };
type KnowledgeItem = { id:string; title:string; content:string; updated:string; file_name?:string|null; mime_type?:string|null };
type ChatMessage = { role:"user"|"assistant"; content:string };
type Conversation = { id:string; botId:string|null; name:string; channel:string; date:string; status:string; preview:string; messages:ChatMessage[] };
const marketplaceIcons:Record<string,React.ElementType> = {
  headphones:Headphones, "message-circle-question":MessageCircleQuestion, "shield-question":ShieldQuestion,
  "messages-square":MessagesSquare, "calendar-days":CalendarDays, target:Target,
  "user-round":UserRound, "briefcase-business":BriefcaseBusiness, "shield-check":ShieldCheck,
  mail:Mail, "pen-tool":PenTool, megaphone:Megaphone, search:Search, sparkles:Sparkles,
  "shopping-bag":ShoppingBag, truck:Truck, "package-check":PackageCheck,
  "refresh-ccw":RefreshCcw, "shopping-cart":ShoppingCart, users:Users,
  "file-text":FileText, receipt:Receipt, wallet:Wallet, calculator:Calculator,
  activity:Activity, workflow:Workflow, bot:Bot
};

const marketplaceBots: MarketplaceBot[] = [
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
function useDemoData(){
  const [bots,setBotsState]=useState<BotItem[]>([]);
  const [knowledge,setKnowledgeState]=useState<KnowledgeItem[]>([]);
  const [conversations,setConversations]=useState<Conversation[]>([]);
  const [connections,setConnectionsState]=useState<Record<string,{connected:boolean;value:string;id:string;botId:string;webhookUrl:string}>>({whatsapp:{connected:false,value:"",id:"",botId:"",webhookUrl:""},telegram:{connected:false,value:"",id:"",botId:"",webhookUrl:""},discord:{connected:false,value:"",id:"",botId:"",webhookUrl:""}});
  const [plan,setPlanState]=useState<string>("Starter");
  const [subscriptionStatus,setSubscriptionStatus]=useState<string>("Preview");
  const [user,setUser]=useState<User|null>(null);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  const [overview,setOverview]=useState<any>(null);
  const [conversationDetails,setConversationDetails]=useState<Record<string,ConversationDetail>>({});
  const botSyncQueue=useRef<Promise<void>>(Promise.resolve());
  useEffect(()=>{
    if(!token.get()){setLoading(false);return;}
    let live=true;
    Promise.all([api.me(),api.bots(),api.knowledge(),api.conversations(),api.channels(),api.subscription(),api.overview()])
      .then(([u,b,k,c,ch,sub,stats])=>{
        if(!live)return;
        setUser(u);setBotsState(b);
        setKnowledgeState(k.map(x=>({...x,updated:new Date(x.updated_at||x.created_at||Date.now()).toLocaleDateString()})));
        setConversations(c.map(x=>({id:x.id,botId:x.bot_id,name:x.customer_name,channel:x.channel.replace("_"," "),date:new Date(x.updated_at).toLocaleString(),status:x.status,preview:"Open conversation",messages:[]})));
        const mapped:any={whatsapp:{connected:false,value:"",id:"",botId:"",webhookUrl:""},telegram:{connected:false,value:"",id:"",botId:"",webhookUrl:""},discord:{connected:false,value:"",id:"",botId:"",webhookUrl:""}};
        ch.forEach((x:ChannelRecord)=>{const key=x.provider.toLowerCase();mapped[key]={connected:x.connected,value:x.display_name||x.external_account_id||"",id:x.id,botId:x.bot_id||"",webhookUrl:x.webhook_url||""};});
        setConnectionsState(mapped);setPlanState(sub?.plan||"Starter");setSubscriptionStatus(sub?.status||"Preview");setOverview(stats);
      }).catch(e=>{if(live)setError(e.message);})
      .finally(()=>{if(live)setLoading(false);});
    return ()=>{live=false;};
  },[]);
  const setBots = (action:React.SetStateAction<BotItem[]>)=>{
    const previous=bots;
    const next=typeof action==="function"?(action as (v:BotItem[])=>BotItem[])(previous):action;
    setBotsState(next);
    botSyncQueue.current=botSyncQueue.current.then(async()=>{
      const oldIds=new Set(previous.map(x=>x.id)),newIds=new Set(next.map(x=>x.id));
      for(const old of previous){if(!newIds.has(old.id))await api.deleteBot(old.id);}
      for(const item of next){
        const old=previous.find(x=>x.id===item.id);
        const payload:Partial<BotRecord>={id:item.id,name:item.name,description:item.description,instructions:item.instructions,language:item.language,status:item.status as BotRecord["status"],welcome:item.welcome||"",marketplace_image_url:item.marketplace_image_url||null};
        if(!old)await api.createBot(payload as any);
        else if(JSON.stringify(old)!==JSON.stringify(item))await api.updateBot(item.id,payload);
      }
      const persisted=await api.bots();
      setBotsState(persisted);
    }).catch(async(e)=>{
      setError(e instanceof Error?e.message:"Unable to save chatbot to the database");
      try{setBotsState(await api.bots());}catch{}
    });
  };
  const addPersistedBot = (bot:BotRecord)=>{setBotsState(current=>current.some(item=>item.id===bot.id)?current:[...current,bot]);};
  const refreshBots=async()=>{const [rows,stats]=await Promise.all([api.bots(),api.overview()]);setBotsState(rows);setOverview(stats);return rows;};
  const refreshConversations=async()=>{const [rows,stats]=await Promise.all([api.conversations(),api.overview()]);setConversations(rows.map(x=>({id:x.id,botId:x.bot_id,name:x.customer_name,channel:x.channel.replace("_"," "),date:new Date(x.updated_at).toLocaleString(),status:x.status,preview:"Open conversation",messages:[]})));setOverview(stats);return rows;};
  const refreshKnowledge=async()=>{const rows=await api.knowledge();setKnowledgeState(rows.map(x=>({...x,updated:new Date(x.updated_at||x.created_at||Date.now()).toLocaleDateString()})));return rows;};

  const setKnowledge = (action:React.SetStateAction<KnowledgeItem[]>)=>{
    const next=typeof action==="function"?(action as (v:KnowledgeItem[])=>KnowledgeItem[])(knowledge):action;
    const oldIds=new Set(knowledge.map(x=>x.id)),newIds=new Set(next.map(x=>x.id));
    knowledge.filter(x=>!newIds.has(x.id)).forEach(x=>api.deleteKnowledge(x.id).catch(e=>setError(e.message)));
    next.forEach(x=>{
      const old=knowledge.find(y=>y.id===x.id);
      const body={id:x.id,title:x.title,content:x.content};
      if(!old)api.createKnowledge(body as any).catch(e=>setError(e.message));
      else if(old.title!==x.title||old.content!==x.content)api.updateKnowledge(x.id,body).catch(e=>setError(e.message));
    });
    setKnowledgeState(next);
  };
  const setConnections = (action:React.SetStateAction<Record<string,{connected:boolean;value:string;id:string;botId:string;webhookUrl:string}>>)=>{
    const next=typeof action==="function"?(action as (v:Record<string,{connected:boolean;value:string;id:string;botId:string;webhookUrl:string}>)=>Record<string,{connected:boolean;value:string;id:string;botId:string;webhookUrl:string}>)(connections):action;
    setConnectionsState(next);
  };
  const refreshChannels=async()=>{
    const rows=await api.channels();
    const mapped:any={whatsapp:{connected:false,value:"",id:"",botId:"",webhookUrl:""},telegram:{connected:false,value:"",id:"",botId:"",webhookUrl:""},discord:{connected:false,value:"",id:"",botId:"",webhookUrl:""}};
    rows.forEach(x=>{mapped[x.provider.toLowerCase()]={connected:x.connected,value:x.display_name||x.external_account_id||"",id:x.id,botId:x.bot_id||"",webhookUrl:x.webhook_url||""};});
    setConnectionsState(mapped);
  };
  const setPlan=(value:string)=>{setPlanState(value);api.updatePlan(value).catch(e=>setError(e.message));};
  return {bots,setBots,addPersistedBot,refreshBots,knowledge,setKnowledge,refreshKnowledge,conversations,setConversations,refreshConversations,connections,setConnections,refreshChannels,plan,setPlan,subscriptionStatus,user,loading,error,overview,conversationDetails,setConversationDetails};
}

function Shell({children}:{children:React.ReactNode}){
  const [mobileOpen,setMobileOpen]=useState(false);
  const links=[{to:"/",label:"Overview",icon:LayoutDashboard},{to:"/marketplace",label:"Bot Marketplace",icon:Bot},{to:"/playground",label:"AI Playground",icon:Sparkles},{to:"/conversations",label:"Conversations",icon:MessageSquare},{to:"/knowledge",label:"Knowledge base",icon:BookOpen},{to:"/analytics",label:"Analytics",icon:Activity}];
  return <div className="shell">{mobileOpen&&<button className="sidebar-backdrop" aria-label="Close navigation menu" onClick={()=>setMobileOpen(false)}/>}<aside className={`sidebar ${mobileOpen?"mobile-open":""}`}><Link to="/" className="logo" aria-label="RobotBox home" onClick={()=>setMobileOpen(false)}><span className="brand"><Sparkles size={17}/></span> RobotBox</Link><small>WORKSPACE</small>{links.map(item=><NavLink key={item.to} end={item.to==="/"} to={item.to} onClick={()=>setMobileOpen(false)}><item.icon/>{item.label}</NavLink>)}<small className="side-label">CHANNELS</small><NavLink to="/channels/whatsapp" onClick={()=>setMobileOpen(false)}><MessageCircle/>WhatsApp</NavLink><NavLink to="/channels/telegram" onClick={()=>setMobileOpen(false)}><Send/>Telegram</NavLink><NavLink to="/channels/discord" onClick={()=>setMobileOpen(false)}><Gamepad2/>Discord</NavLink><small className="side-label">MANAGE</small><NavLink to="/settings" onClick={()=>setMobileOpen(false)}><Settings/>Bot settings</NavLink><NavLink to="/billing" onClick={()=>setMobileOpen(false)}><CreditCard/>Subscription</NavLink><div className="sidebar-bottom"><Link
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
  </Link><div className="profile"><span className="avatar">A</span><span><b>AgentFlow workspace</b><small>Signed in</small></span><MoreHorizontal size={17}/></div></div></aside><main><header className="topbar"><button className="mobile-menu" onClick={()=>setMobileOpen(!mobileOpen)}>☰</button><span className="crumb">Workspace <span>/</span> Dashboard</span><div className="top-actions"><span className="demo-pill"><span/> Connected</span><button className="icon-button" title="Help"><CircleHelp size={18}/></button><button className="secondary signout" onClick={()=>{token.set(null);window.location.assign("/login");}}>Sign out</button><span className="avatar">A</span></div></header>{children}</main></div>;
}
function PageHead({eyebrow,title,description,action}:{eyebrow:string;title:string;description:string;action?:React.ReactNode}){return <div className="page-head"><div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p className="muted">{description}</p></div>{action}</div>;}
function Dashboard({data}:{data:ReturnType<typeof useDemoData>}){
 const [newName,setNewName]=useState("New AI Assistant");const [newImage,setNewImage]=useState("/bots/personal-assistant.webp");const [showCreate,setShowCreate]=useState(false);const nav=useNavigate();
 const botImageChoices=["customer-support","personal-assistant","sales-agent","content-writer","accounting-assistant","technical-support","appointment-assistant","social-media","business-analyst","hr-assistant","document-assistant","shopping-assistant","returns-assistant","lead-generator","meeting-assistant","seo-specialist","ad-copywriter","email-marketing","cart-recovery","order-tracker","expense-manager","invoice-assistant","operations-manager","recruitment-agent","real-estate-sales","product-recommender","insurance-advisor","faq-assistant","complaint-manager","follow-up-agent"];
 async function create(e:FormEvent){e.preventDefault();try{const bot=await api.createBot({id:crypto.randomUUID(),name:newName.trim()||"New AI Assistant",description:"Your AI chatbot",instructions:"Be helpful, accurate and concise.",language:"English",status:"Draft",welcome:"Hello! How can I help you today?",marketplace_image_url:newImage});data.addPersistedBot(bot);nav(`/settings?bot=${bot.id}`);}catch(err){alert(err instanceof Error?err.message:"Could not create chatbot");}}
 const connected=Object.values(data.connections).filter((x:{connected:boolean})=>x.connected).length;
 useEffect(()=>{let live=true;const refresh=()=>{if(live)data.refreshBots().catch(()=>{});};refresh();window.addEventListener("focus",refresh);return()=>{live=false;window.removeEventListener("focus",refresh);};},[]);
 return <Shell><section className="page"><PageHead eyebrow="OVERVIEW" title="Welcome to RobotBox" description="Your AI assistant workspace at a glance." action={<button className="primary" onClick={()=>setShowCreate(!showCreate)}><Plus size={16}/> Create chatbot</button>}/>
 <div className="welcome-banner"><div><span className="banner-tag"><Sparkles size={13}/> YOUR AI WORKSPACE</span><h2>Build better conversations.<br/>Automate the busywork.</h2><p>Set up your assistant, connect a channel and let it help your customers around the clock.</p><button className="banner-button" onClick={()=>nav("/settings")}>Configure your assistant <ArrowUpRight size={15}/></button></div><div className="banner-art"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="art-core"><Bot size={48}/></div><span className="float-chip chip-one"><MessageCircle size={15}/> Always on</span><span className="float-chip chip-two"><Zap size={15}/> AI powered</span></div></div>
 <div className="stats"><div className="stat-card"><div className="stat-top"><span>Chatbots</span><span className="stat-icon purple"><Bot/></span></div><b>{data.overview?.bot_count ?? data.bots.length}</b><small>{data.overview?.active_bots ?? data.bots.filter(b=>b.status==="Active").length} active in this workspace</small></div><div className="stat-card"><div className="stat-top"><span>Connected channels</span><span className="stat-icon green"><Activity/></span></div><b>{data.overview?.connected_channels ?? connected} <em>/ 3</em></b><small>WhatsApp, Telegram and Discord</small></div><div className="stat-card"><div className="stat-top"><span>Conversations</span><span className="stat-icon blue"><MessageSquare/></span></div><b>{data.overview?.conversation_count ?? data.conversations.length}</b><small>{data.overview?.open_conversations ?? data.conversations.filter(c=>c.status==="Open").length} currently open</small></div><div className="stat-card"><div className="stat-top"><span>Messages</span><span className="stat-icon orange"><MessageCircle/></span></div><b>{data.overview?.message_count ?? 0}</b><small>Saved in your PostgreSQL workspace</small></div></div>
 {showCreate&&<form className="inline-create bot-create-form" onSubmit={create}><div className="bot-create-fields"><label>Assistant name<input value={newName} onChange={e=>setNewName(e.target.value)} placeholder="Give your chatbot a name" autoFocus/></label><label>Choose category<select value={newImage} onChange={e=>setNewImage(e.target.value)}>{botImageChoices.map(key=><option key={key} value={`/bots/${key}.webp`}>{key.replace(/-/g," ").replace(/\b\w/g,(c: string)=>c.toUpperCase())}</option>)}</select></label><div className="bot-image-choice-preview"><img src={newImage} alt="Selected bot character"/></div></div><div className="bot-create-actions"><button className="primary">Create chatbot</button><button type="button" className="secondary" onClick={()=>setShowCreate(false)}>Cancel</button></div></form>}
 <div className="section-row"><div><h2>Your chatbots</h2><p className="muted">Manage the assistants in your workspace.</p></div><button className="text-button" onClick={()=>nav("/settings")}>Manage settings <ArrowUpRight size={14}/></button></div>
 <div className="bot-grid">{data.bots.map(bot=><div className="bot-tile" key={bot.id}><div className="tile-head">{bot.marketplace_image_url?<img className="overview-bot-image" src={bot.marketplace_image_url} alt={`${bot.name} AI character`}/>:<div className="bot-icon"><Bot/></div>}<span className={`status ${bot.status.toLowerCase()==="active"?"success":"draft"}`}>{bot.status}</span></div><h3>{bot.name}</h3><p>{bot.description||"No description added yet."}</p><div className="tile-foot"><span>{bot.language}</span><button onClick={()=>nav(`/settings?bot=${bot.id}`)}>Open settings <ArrowUpRight size={14}/></button></div></div>)}<button className="add-tile" onClick={()=>setShowCreate(true)}><span><Plus/></span><b>Create another chatbot</b><small>Set up a new AI assistant</small></button></div>
 <div className="section-row"><div><h2>Get started</h2><p className="muted">A few steps to get your assistant ready.</p></div></div><div className="setup-grid"><button onClick={()=>nav("/settings")}><span className="step-icon"><Settings/></span><span><b>1. Configure your bot</b><small>Set its name, instructions and greeting.</small></span><ArrowUpRight/></button><button onClick={()=>nav("/knowledge")}><span className="step-icon"><BookOpen/></span><span><b>2. Add knowledge</b><small>Give your assistant useful information.</small></span><ArrowUpRight/></button><button onClick={()=>nav("/channels/whatsapp")}><span className="step-icon"><MessageCircle/></span><span><b>3. Connect a channel</b><small>Prepare WhatsApp, Telegram or Discord.</small></span><ArrowUpRight/></button></div>
 </section></Shell>;
}
function BotSettings({data}:{data:ReturnType<typeof useDemoData>}){
 const [searchParams]=useSearchParams();const [selected,setSelected]=useState(searchParams.get("bot")||data.bots[0]?.id||"");const bot=data.bots.find(b=>b.id===selected);const [saved,setSaved]=useState(false);const [publishing,setPublishing]=useState(false);const [publishError,setPublishError]=useState("");
 useEffect(()=>{if(!selected&&data.bots[0])setSelected(data.bots[0].id);},[data.bots,selected]);
 function update<K extends keyof BotItem>(key:K,value:BotItem[K]){data.setBots(bs=>bs.map(b=>b.id===selected?{...b,[key]:value}:b));setSaved(false);}
 function submit(e:FormEvent){e.preventDefault();setSaved(true);}
 async function publish(){if(!bot)return;setPublishing(true);setPublishError("");try{await api.updateBot(bot.id,{name:bot.name,description:bot.description,instructions:bot.instructions,language:bot.language,status:"Active",welcome:bot.welcome||""});await data.refreshBots();setSaved(false);}catch(err){setPublishError(err instanceof Error?err.message:"Unable to publish assistant");}finally{setPublishing(false);}}
 function remove(){if(!bot||!confirm(`Delete ${bot.name}?`))return;data.setBots(bs=>bs.filter(b=>b.id!==selected));setSelected(data.bots.find(b=>b.id!==selected)?.id||"");}
 return <Shell><section className="page"><PageHead eyebrow="CONFIGURATION" title="Bot settings" description="Shape your assistant's identity, tone and behavior."/>{data.bots.length===0?<div className="empty-state"><Bot/><h3>No chatbot yet</h3><p>Create a chatbot from the overview page to configure it here.</p></div>:<><div className="settings-select"><label>Choose chatbot<select value={selected} onChange={e=>setSelected(e.target.value)}>{data.bots.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></label><span className={`status ${bot?.status==="Active"?"success":"draft"}`}>{bot?.status||"Draft"}</span></div>{bot&&<form className="settings-layout" onSubmit={submit}><div className="settings-main panel"><div className="panel-title"><div><h2>General information</h2><p>How your assistant appears to customers.</p></div><span className="soft-icon"><Bot/></span></div><label>Chatbot name<input value={bot.name} onChange={e=>update("name",e.target.value)} required/></label><label>Description<textarea rows={3} value={bot.description} onChange={e=>update("description",e.target.value)}/></label><label>Welcome message<textarea rows={3} value={bot.welcome||""} onChange={e=>update("welcome",e.target.value)}/><small>This is the first message shown when a conversation begins.</small></label><label>Language<select value={bot.language} onChange={e=>update("language",e.target.value)}><option>English</option><option>Swahili</option><option>French</option><option>Spanish</option><option>Arabic</option></select></label><div className="form-divider"/><div className="panel-title"><div><h2>AI instructions</h2><p>Tell your assistant how to respond and what it should prioritize.</p></div><span className="soft-icon"><Sparkles/></span></div><label>System instructions<textarea rows={8} value={bot.instructions} onChange={e=>update("instructions",e.target.value)} placeholder="You are a helpful customer support assistant..."/><small>Tip: Define the assistant's role, tone, boundaries and when to hand off to a human.</small></label><div className="form-actions"><button className="primary"><Check size={15}/> Save changes</button>{saved&&<span className="saved-note"><CheckCircle2 size={15}/> Saved to your workspace</span>}</div></div><aside className="settings-aside"><div className="panel"><h3>Assistant status</h3><p className="muted">{bot.status==="Active"?"Your chatbot is published and active.":"Your chatbot is currently in preview mode."}</p><div className="status-line"><span className={`status ${bot.status==="Active"?"success":"draft"}`}>{bot.status}</span><span className="muted">{bot.status==="Active"?"Published":"Not published"}</span></div>{publishError&&<p className="auth-error">{publishError}</p>}<button type="button" className="secondary full" onClick={publish} disabled={publishing||bot.status==="Active"}>{publishing?"Publishing…":bot.status==="Active"?"Assistant published":"Publish assistant"} <ArrowUpRight size={14}/></button><button type="button" className="text-button" onClick={()=>window.location.assign(`/bots/${bot.id}`)}>Test in AI Playground <ArrowUpRight size={14}/></button></div><div className="panel danger-panel"><h3>Danger zone</h3><p className="muted">Permanently remove this chatbot from your workspace.</p><button type="button" className="danger-button" onClick={remove}><Trash2 size={14}/> Delete chatbot</button></div></aside></form>}</>}</section></Shell>;
}
function ChannelPage({kind,data}:{kind:"whatsapp"|"telegram"|"discord";data:ReturnType<typeof useDemoData>}){
 const isWa=kind==="whatsapp";const isTelegram=kind==="telegram";const title=isWa?"WhatsApp":isTelegram?"Telegram":"Discord";
 const item=data.connections[kind]||{connected:false,value:"",id:"",botId:"",webhookUrl:""};
 const [botId,setBotId]=useState(item.botId||data.bots[0]?.id||"");
 const [botToken,setBotToken]=useState("");const [phoneId,setPhoneId]=useState("");const [wabaId,setWabaId]=useState("");const [accessToken,setAccessToken]=useState("");const [verifyToken,setVerifyToken]=useState("");const [appSecret,setAppSecret]=useState("");
 const [busy,setBusy]=useState(false);const [error,setError]=useState("");const [saved,setSaved]=useState(false);
 useEffect(()=>{if(item.botId)setBotId(item.botId);else if(!botId&&data.bots[0])setBotId(data.bots[0].id);},[item.botId,data.bots]);
 async function submit(e:FormEvent){e.preventDefault();setBusy(true);setError("");setSaved(false);try{
   if(isTelegram)await api.connectTelegram({bot_token:botToken,bot_id:botId});
   else if(isWa)await api.connectWhatsApp({phone_number_id:phoneId,waba_id:wabaId,access_token:accessToken,verify_token:verifyToken,app_secret:appSecret,bot_id:botId});
   else throw new Error("Discord integration is not implemented yet.");
   await data.refreshChannels();setSaved(true);setBotToken("");setAccessToken("");setAppSecret("");
 }catch(err){setError(err instanceof Error?err.message:"Could not connect channel");}finally{setBusy(false);}}
 async function disconnect(){if(!confirm(`Disconnect ${title}?`))return;setBusy(true);setError("");try{await api.disconnectChannel(kind.toUpperCase());await data.refreshChannels();setSaved(false);}catch(err){setError(err instanceof Error?err.message:"Could not disconnect channel");}finally{setBusy(false);}}
 const webhook=item.webhookUrl||"The backend will generate this after connection.";
 return <Shell><section className="page"><PageHead eyebrow="CHANNEL INTEGRATIONS" title={`${title} connection`} description={`Connect ${title} to a chatbot and receive customer messages directly in your AgentFlow inbox.`}/><div className="integration-layout"><div className="integration-main panel"><div className={`integration-hero ${kind}`}><div className="integration-logo">{isWa?<MessageCircle size={34}/>:isTelegram?<Send size={34}/>:<Gamepad2 size={34}/>}</div><div><h2>{title}</h2><p>{isWa?"WhatsApp Business Cloud API":isTelegram?"Telegram Bot API":"Discord"}</p></div><span className={`status ${item.connected?"success":"draft"}`}>{item.connected?"Connected":"Not connected"}</span></div>
 {!data.bots.length?<div className="callout"><ShieldCheck size={18}/><div><b>Create a chatbot first</b><p>Each channel must be assigned to one of your saved chatbots.</p></div></div>:<form className="channel-form" onSubmit={submit}>
 <h3>{isWa?"Connect WhatsApp Cloud API":isTelegram?"Connect your Telegram bot":"Discord setup"}</h3>
 <label>Chatbot<select value={botId} onChange={e=>setBotId(e.target.value)} required><option value="">Select a chatbot</option>{data.bots.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
 {isTelegram&&<label>Telegram bot token<input type="password" value={botToken} onChange={e=>setBotToken(e.target.value)} placeholder="Paste the token from @BotFather" required autoComplete="off"/><small>The token is sent directly to your backend and encrypted before storage.</small></label>}
 {isWa&&<><label>Phone Number ID<input value={phoneId} onChange={e=>setPhoneId(e.target.value)} required placeholder="Meta WhatsApp Phone Number ID"/></label><label>WhatsApp Business Account ID (WABA ID)<input value={wabaId} onChange={e=>setWabaId(e.target.value)} required placeholder="WABA ID"/></label><label>Permanent access token<input type="password" value={accessToken} onChange={e=>setAccessToken(e.target.value)} required placeholder="Meta system-user access token" autoComplete="off"/></label><label>Webhook verify token<input type="password" value={verifyToken} onChange={e=>setVerifyToken(e.target.value)} required minLength={8} placeholder="Create a random phrase (8+ characters)" autoComplete="off"/></label><label>Meta App Secret<input type="password" value={appSecret} onChange={e=>setAppSecret(e.target.value)} required placeholder="Found in Meta App Settings → Basic" autoComplete="off"/></label></>}
 {isTelegram||isWa?<div className="form-actions"><button className="primary" disabled={busy||!botId||(isTelegram?!botToken:!phoneId||!wabaId||!accessToken||!verifyToken||!appSecret)}>{busy?"Connecting…":`Connect ${title}`}</button>{saved&&<span className="saved-note"><CheckCircle2 size={15}/> Connected and saved in PostgreSQL</span>}</div>:<p className="muted">Discord integration is not part of this release.</p>}
 {error&&<p className="auth-error">{error}</p>}
 </form>}
 {item.connected&&<div className="saved-reference"><b>Connected account:</b> {item.value}<br/><b>Assigned chatbot:</b> {data.bots.find(b=>b.id===item.botId)?.name||"Unknown"}<p><small>Webhook callback URL</small><br/><code>{webhook}</code></p><button className="danger-button" onClick={disconnect} disabled={busy}>Disconnect {title}</button></div>}
 </div><aside className="integration-aside panel"><div className="aside-icon"><ShieldCheck/></div><h3>Before connecting</h3>{isWa?<ul className="requirements"><li>Meta Business portfolio and WhatsApp Business Account.</li><li>Phone Number ID and WABA ID.</li><li>System-user access token with `whatsapp_business_messaging` and `whatsapp_business_management` permissions.</li><li>Public HTTPS backend URL and Meta webhook subscription for the `messages` field.</li></ul>:isTelegram?<ul className="requirements"><li>Create a bot with Telegram's @BotFather.</li><li>Copy the bot token; keep it private.</li><li>Expose your backend over public HTTPS. Telegram webhooks require HTTPS.</li><li>Send `/start` to your bot to begin a conversation.</li></ul>:<p className="muted">Discord is not implemented yet.</p>}
 <div className="form-divider"/><p className="muted">Webhook base URL</p><code>{import.meta.env.VITE_API_URL||"http://127.0.0.1:8000"}</code><p className="muted">For local development, use an HTTPS tunnel (for example, Cloudflare Tunnel or ngrok) and set the resulting URL as PUBLIC_BASE_URL in backend/.env.</p><a className="external-link" href={isWa?"https://developers.facebook.com/docs/whatsapp/cloud-api": "https://core.telegram.org/bots/api"} target="_blank" rel="noreferrer">Official {title} documentation <ExternalLink size={13}/></a></aside></div></section></Shell>;
}
function Knowledge({data}:{data:ReturnType<typeof useDemoData>}){
 const [title,setTitle]=useState("");const [content,setContent]=useState("");const [query,setQuery]=useState("");const [editing,setEditing]=useState<string|null>(null);const [selectedFile,setSelectedFile]=useState<File|null>(null);const [uploadBusy,setUploadBusy]=useState(false);const [uploadError,setUploadError]=useState("");
 const filtered=useMemo(()=>data.knowledge.filter(k=>(k.title+" "+k.content+" "+(k.file_name||"")).toLowerCase().includes(query.toLowerCase())),[data.knowledge,query]);
 function submit(e:FormEvent){e.preventDefault();if(!title.trim()||!content.trim())return;if(editing)data.setKnowledge(ks=>ks.map(k=>k.id===editing?{...k,title,content,updated:"Just now"}:k));else data.setKnowledge(ks=>[{id:crypto.randomUUID(),title,content,updated:"Just now"},...ks]);setTitle("");setContent("");setEditing(null);}
 async function upload(){if(!selectedFile||!title.trim())return;setUploadBusy(true);setUploadError("");try{await api.uploadKnowledge(title.trim(),selectedFile);await data.refreshKnowledge();setTitle("");setSelectedFile(null);}catch(err){setUploadError(err instanceof Error?err.message:"Upload failed");}finally{setUploadBusy(false);}}
 function edit(k:KnowledgeItem){setEditing(k.id);setTitle(k.title);setContent(k.content);window.scrollTo({top:0,behavior:"smooth"});}
 return <Shell><section className="page"><PageHead eyebrow="AI KNOWLEDGE" title="Knowledge base" description="Give your assistant trusted information, documents and images to use when answering questions." action={<span className="count-pill"><FileText size={14}/>{data.knowledge.length} sources</span>}/><div className="knowledge-layout"><div className="panel knowledge-form"><div className="panel-title"><div><h2>{editing?"Edit knowledge source":"Add knowledge"}</h2><p>Add text or upload a document or image for your AI assistant.</p></div><span className="soft-icon"><Plus/></span></div><form onSubmit={submit}><label>Source title<input value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Product catalogue or returns policy" required/></label><label>Text content<textarea rows={7} value={content} onChange={e=>setContent(e.target.value)} placeholder="Write or paste useful information for your assistant..."/></label><div className="form-actions"><button className="primary" disabled={!title.trim()||!content.trim()}><Plus size={15}/>{editing?"Update text source":"Save text source"}</button>{editing&&<button type="button" className="secondary" onClick={()=>{setEditing(null);setTitle("");setContent("");}}>Cancel</button>}</div></form><div className="knowledge-upload"><label>Upload a document or image<input type="file" accept=".pdf,.docx,.txt,.md,.csv,.png,.jpg,.jpeg,.webp,.gif" onChange={e=>setSelectedFile(e.target.files?.[0]||null)}/></label>{selectedFile&&<p className="selected-upload"><FileText size={14}/>{selectedFile.name} · {(selectedFile.size/1024/1024).toFixed(2)} MB</p>}<button type="button" className="secondary" onClick={upload} disabled={!selectedFile||!title.trim()||uploadBusy}><Upload size={15}/>{uploadBusy?"Uploading…":"Upload to knowledge base"}</button>{uploadError&&<p className="auth-error">{uploadError}</p>}<p className="fine-print"><ShieldCheck size={13}/> PDF, Word, text, CSV and image uploads up to 12 MB. Image uploads are provided to vision-capable AI models; text is extracted from supported documents.</p></div></div><div className="knowledge-list"><div className="list-heading"><div><h2>Your sources</h2><p className="muted">Documents and text stored in PostgreSQL.</p></div><div className="search-box"><Search size={15}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search sources"/></div></div>{filtered.length?filtered.map(k=><article className="knowledge-item" key={k.id}><div className="source-icon">{k.mime_type?.startsWith("image/")?<FileImage/>:<FileText/>}</div><div className="source-body"><h3>{k.title}</h3><p>{k.file_name||k.content}</p><small>{k.file_name?`Uploaded file · ${k.file_name}`:"Text source"} · Updated {k.updated}</small></div><div className="source-actions">{!k.file_name&&<button className="icon-button" title="Edit" onClick={()=>edit(k)}><Settings size={15}/></button>}<button className="icon-button" title="Delete" onClick={()=>data.setKnowledge(ks=>ks.filter(x=>x.id!==k.id))}><Trash2 size={15}/></button></div></article>):<div className="empty-state"><BookOpen/><h3>No sources found</h3><p>Try another search or add a source.</p></div>}</div></div></section></Shell>;
}
function Conversations({data}:{data:ReturnType<typeof useDemoData>}){
 const [query,setQuery]=useState("");const [filter,setFilter]=useState("All");const [selected,setSelected]=useState("");const [loadingDetail,setLoadingDetail]=useState(false);
 useEffect(()=>{data.refreshConversations().catch(()=>{});const timer=window.setInterval(()=>data.refreshConversations().catch(()=>{}),4000);return()=>window.clearInterval(timer);},[]);
 useEffect(()=>{if(!selected&&data.conversations[0])setSelected(data.conversations[0].id);},[data.conversations,selected]);
 useEffect(()=>{if(!selected)return;let live=true;const refresh=async()=>{try{setLoadingDetail(true);const detail=await api.conversation(selected);if(live)data.setConversationDetails((all:any)=>({...all,[selected]:detail}));const rows=await api.conversations();if(live)data.setConversations(rows.map(x=>({id:x.id,botId:x.bot_id,name:x.customer_name,channel:x.channel.replace("_"," "),date:new Date(x.updated_at).toLocaleString(),status:x.status,preview:"Open conversation",messages:[]})));}catch{}finally{if(live)setLoadingDetail(false);}};refresh();const timer=window.setInterval(refresh,3000);return()=>{live=false;window.clearInterval(timer);};},[selected]);
 const rows=data.conversations.filter(c=>(filter==="All"||c.status===filter)&&(c.name+" "+c.preview+" "+c.channel).toLowerCase().includes(query.toLowerCase()));const active=data.conversations.find(c=>c.id===selected);const activeBot=active?.botId?data.bots.find(b=>b.id===active.botId):undefined;const detail=selected?data.conversationDetails[selected]:undefined;
 return <Shell><section className="page"><PageHead eyebrow="INBOX" title="Conversations" description="Live conversation records synchronized with your PostgreSQL database." action={<span className="count-pill"><MessageSquare size={14}/>{data.conversations.length} conversations</span>}/><div className="inbox-toolbar"><div className="search-box"><Search size={15}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search conversations"/></div><select value={filter} onChange={e=>setFilter(e.target.value)}><option>All</option><option>Open</option><option>Resolved</option></select><span className="live-indicator"><i/> Live sync</span></div><div className="inbox-layout"><div className="conversation-list">{rows.map(c=><button key={c.id} className={`conversation-row ${selected===c.id?"selected":""}`} onClick={()=>setSelected(c.id)}><div className="conversation-avatar">{(()=>{const bot=data.bots.find(b=>b.id===c.botId);return bot?.marketplace_image_url?<img src={bot.marketplace_image_url} alt={bot.name}/>:c.name.split(" ").map(x=>x[0]).join("");})()}</div><div className="conversation-copy"><div className="conversation-title"><b>{c.name}</b><small>{c.date}</small></div><p className="conversation-bot-name">{data.bots.find(b=>b.id===c.botId)?.name||"Unassigned assistant"}</p><div className="conversation-meta"><span>{c.channel}</span><span className={`status ${c.status.toLowerCase()==="open"?"open":"success"}`}>{c.status}</span></div></div></button>)}{!rows.length&&<div className="empty-state"><MessageSquare/><p>No conversations match your search.</p></div>}</div><div className="conversation-detail">{active?<><div className="detail-head"><div className="conversation-avatar bot-avatar">{activeBot?.marketplace_image_url?<img src={activeBot.marketplace_image_url} alt={activeBot.name}/>:active.name.split(" ").map(x=>x[0]).join("")}</div><div><b>{active.name}</b><small>{activeBot?.name||"Unassigned assistant"} · {active.channel}</small></div><span className={`status ${active.status.toLowerCase()==="open"?"open":"success"}`}>{active.status}</span></div><div className="detail-messages">{(detail?.messages||[]).map((m,i)=><div key={m.id||i} className={`bubble ${m.role.toLowerCase()==="user"?"user":"assistant"}`}>{m.content}</div>)}</div>{loadingDetail&&<small className="muted">Syncing latest messages…</small>}<div className="preview-notice"><ShieldCheck size={15}/> Incoming customer messages and AI replies are saved in PostgreSQL and refreshed automatically.</div></>:<div className="empty-state"><MessageCircle/><h3>Select a conversation</h3><p>Choose a conversation to view its messages.</p></div>}</div></div></section></Shell>;
}
function Analytics({data}:{data:ReturnType<typeof useDemoData>}){
 const count=(channel:string)=>data.overview?.channel_breakdown?.[channel] ?? data.conversations.filter(c=>c.channel.toUpperCase().replace(" ","_")===channel).length;const total=data.overview?.conversation_count || data.conversations.length || 0;
 return <Shell><section className="page"><PageHead eyebrow="PERFORMANCE" title="Analytics" description="Understand how your AI assistant is performing." action={<span className="count-pill">Last 7 days <ChevronDown size={14}/></span>}/><div className="analytics-note"><Activity size={17}/><span>Metrics below are calculated from records in your PostgreSQL workspace.</span></div><div className="stats analytics-stats"><div className="stat-card"><div className="stat-top"><span>Total conversations</span><span className="stat-icon purple"><MessageSquare/></span></div><b>{data.overview?.conversation_count ?? data.conversations.length}</b><small><ArrowUpRight size={12}/> Database records</small></div><div className="stat-card"><div className="stat-top"><span>Resolution rate</span><span className="stat-icon green"><CheckCircle2/></span></div><b>{total?Math.round(data.conversations.filter(c=>c.status==="Resolved").length/total*100):0}%</b><small>Resolved conversations</small></div><div className="stat-card"><div className="stat-top"><span>Avg. response time</span><span className="stat-icon blue"><Zap/></span></div><b>—</b><small>Response-time tracking not enabled</small></div><div className="stat-card"><div className="stat-top"><span>Active chatbots</span><span className="stat-icon orange"><Bot/></span></div><b>{data.overview?.active_bots ?? data.bots.filter(b=>b.status==="Active").length}</b><small>{data.overview?.bot_count ?? data.bots.length} total created</small></div></div><div className="analytics-grid"><div className="panel chart-panel"><div className="section-row"><div><h2>Conversation activity</h2><p className="muted">Conversation totals are available; daily history is not yet tracked.</p></div><span className="chart-legend"><i/> Conversations</span></div><div className="analytics-activity-summary"><div><b>{data.overview?.message_count ?? 0}</b><span>Total messages saved</span></div><div><b>{data.overview?.open_conversations ?? data.conversations.filter(c=>c.status==="Open").length}</b><span>Open conversations</span></div><div><b>{data.overview?.connected_channels ?? 0}</b><span>Connected channels</span></div><p className="muted">These figures are retrieved from your PostgreSQL workspace. Daily trend reporting will be added in a later analytics release.</p></div></div><div className="panel channel-chart"><h2>Channel breakdown</h2><p className="muted">Conversation sources from saved records</p><div className="legend-list"><span>Web chat <b>{Math.round(count("WEB_CHAT")/total*100)}%</b></span><span>WhatsApp <b>{Math.round(count("WHATSAPP")/total*100)}%</b></span><span>Telegram <b>{Math.round(count("TELEGRAM")/total*100)}%</b></span><span>Discord <b>{Math.round(count("DISCORD")/total*100)}%</b></span></div></div></div></section></Shell>;
}
function Billing({data}:{data:ReturnType<typeof useDemoData>}){
 const plans=[{name:"Free",price:"$0",desc:"Explore the basics",features:["1 chatbot","100 messages / month","Web preview"]},{name:"Starter",price:"$19",desc:"For growing projects",features:["3 chatbots","2,000 messages / month","Knowledge base","Basic analytics"]},{name:"Pro",price:"$49",desc:"For teams scaling support",features:["10 chatbots","10,000 messages / month","Messaging integrations","Advanced analytics"]},{name:"Business",price:"$99",desc:"For established businesses",features:["Unlimited chatbots","Higher message limits","Team workspace","Priority support"]}];
 return <Shell><section className="page"><PageHead eyebrow="BILLING" title="Plans & subscription" description="Choose the plan that fits your chatbot needs." action={<span className="count-pill"><CreditCard size={14}/> Subscription overview</span>}/><div className="billing-current panel"><div className="current-plan-icon"><Wallet/></div><div className="current-plan-copy"><small>CURRENT PLAN</small><h2>{data.plan} <span className="status draft">Preview</span></h2><p>Your selected plan is stored in your workspace. Payment processing is not configured.</p></div><div className="usage-block"><div><span>Monthly message usage</span><b>—</b></div><div className="usage-track"><i/></div><small>Message usage tracking is not enabled</small></div></div><div className="section-row"><div><h2>Choose your plan</h2><p className="muted">Pricing is a starting point for the product preview.</p></div><span className="count-pill">Monthly billing</span></div><div className="plans-grid">{plans.map(p=><article className={`plan-card ${data.plan===p.name?"selected-plan":""}`} key={p.name}>{p.name==="Pro"&&<span className="popular-label">POPULAR</span>}<h3>{p.name}</h3><p>{p.desc}</p><div className="plan-price">{p.price}<small>/ month</small></div><ul>{p.features.map(f=><li key={f}><Check size={14}/>{f}</li>)}</ul><button className={data.plan===p.name?"secondary full":"primary full"} onClick={()=>data.setPlan(p.name)}>{data.plan===p.name?"Current selection":"Select plan"}</button></article>)}</div><div className="billing-footnote"><ShieldCheck size={16}/><p><b>Payments are not enabled yet.</b> Selecting a plan updates the stored subscription record. Checkout, invoices and payment-provider integration are not enabled.</p></div></section></Shell>;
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
              <Sparkles size={14} /> RobotBox SUPPORT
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
              Quick answers to common questions about RobotBox.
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
            href="mailto:support@RobotBox.com?subject=RobotBox%20Support"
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
  const navigate=useNavigate();
  const [templates,setTemplates]=useState<MarketplaceBotRecord[]>([]);
  const [query,setQuery]=useState("");
  const [category,setCategory]=useState("All bots");
  const [busyId,setBusyId]=useState("");
  const [error,setError]=useState("");
  const [loading,setLoading]=useState(true);
  const categories=["All bots","Customer Support","Sales & Lead Generation","Marketing & Content","E-commerce & Retail","Productivity & Business","Finance & Operations"];

  useEffect(()=>{
    let active=true;
    const params=new URLSearchParams(window.location.search);
    const paymentResult=params.get("payment");
    if(paymentResult){
      const reference=params.get("reference");
      if(paymentResult==="completed"){
        setError("Payment confirmed. Your purchased bot is being added to your workspace.");
        data.refreshBots().catch(()=>{});
      }else if(paymentResult==="pending"){
        setError("Your payment is still pending. Refresh the marketplace in a moment to check the result.");
      }else{
        setError(`Payment status: ${paymentResult.toUpperCase()}${reference?` (reference ${reference})`:""}. No bot was unlocked.`);
      }
      window.history.replaceState({},"",window.location.pathname);
    }
    api.marketplace().then(rows=>{if(active)setTemplates(rows);})
      .catch(err=>{if(active)setError(err instanceof Error?err.message:"Unable to load marketplace bots");})
      .finally(()=>{if(active)setLoading(false);});
    return ()=>{active=false;};
  },[]);

  const installedIds=new Set(data.bots.map(bot=>bot.marketplace_template_id).filter(Boolean));
  const filtered=useMemo(()=>templates.filter(bot=>
    (category==="All bots"||bot.category===category)&&
    (bot.name+" "+bot.description+" "+bot.category).toLowerCase().includes(query.toLowerCase())
  ),[templates,category,query]);
  const featured=templates.filter(bot=>bot.featured);
  const trending=templates.filter(bot=>bot.trending);

  async function installBot(template:MarketplaceBotRecord){
    const existing=data.bots.find(bot=>bot.marketplace_template_id===template.id);
    if(existing){navigate(`/settings?bot=${existing.id}`);return;}
    setBusyId(template.id);setError("");
    try{
      if(template.price_amount>0){
        const checkout=await api.marketplaceCheckout(template.id);
        window.location.assign(checkout.redirect_url);
        return;
      }
      const created=await api.installMarketplaceBot(template.id);
      data.addPersistedBot(created);
      data.refreshBots().catch(()=>{});
      setTemplates(rows=>rows.map(row=>row.id===template.id?{...row,installed:true,installs_count:row.installs_count+1}:row));
      navigate(`/settings?bot=${created.id}`);
    }catch(err){setError(err instanceof Error?err.message:"Unable to install this bot");}
    finally{setBusyId("");}
  }

  function renderCard(template:MarketplaceBotRecord){
    const installed=installedIds.has(template.id)||template.installed;
    return <article className="marketplace-card" key={template.id}>
      <div className="marketplace-card-top">
        <img className="marketplace-bot-image" src={template.image_url} alt={`${template.name} AI character`} loading="lazy"/>
        <span className="marketplace-category">{template.category}</span>
      </div>
      <div className="marketplace-card-content">
        <div className="marketplace-card-badges">
          {template.featured&&<span className="marketplace-badge featured"><Sparkles size={11}/> Cool pick</span>}
          {template.trending&&<span className="marketplace-badge trending"><Zap size={11}/> Trending</span>}
        </div>
        <h3>{template.name}</h3><p>{template.description}</p>
      </div>
      <div className="marketplace-card-bottom">
        <span className={`marketplace-price ${template.pricing_tier}`}>{template.price_amount>0?<ShieldCheck size={12}/>:<CheckCircle2 size={12}/>} {template.price_label}{template.usage_price_per_1k>0?` + $${template.usage_price_per_1k.toFixed(3)}/1K tokens`:""}</span>
        <span className="marketplace-compute">{template.compute_class} compute</span>
        <button className={installed?"secondary":"primary"} disabled={busyId===template.id} onClick={()=>installBot(template)}>
          {busyId===template.id?(template.price_amount>0?"Starting checkout…":"Installing…"):installed?<><CheckCircle2 size={14}/> Configure</>:template.price_amount>0?"Purchase bot":<><Plus size={14}/> Install bot</>}
        </button>
      </div>
    </article>;
  }

  return <Shell><section className="page marketplace-page">
    <PageHead eyebrow="BOT MARKETPLACE" title="Discover AI assistants" description="Explore 30 ready-made assistants for everyday life and growing businesses." action={<span className="count-pill"><Bot size={15}/>{templates.length} available bots</span>}/>
    <div className="marketplace-banner"><div><span className="banner-tag"><Sparkles size={13}/> AGENTFLOW MARKETPLACE</span><h2>Meet your next favourite AI assistant.</h2><p>Choose a specialist, install it into your workspace and customize it around the way you work.</p></div><div className="marketplace-banner-icon"><Bot size={64}/></div></div>
    <div className="marketplace-stats">
      <div className="stat-card"><span>Available bots</span><b>{templates.length}</b></div>
      <div className="stat-card"><span>Free bots</span><b>{templates.filter(bot=>bot.price_amount===0).length}</b></div>
      <div className="stat-card"><span>Installed in workspace</span><b>{data.bots.filter(bot=>bot.marketplace_template_id).length}</b></div>
    </div>
    {error&&<div className="callout"><ShieldCheck size={17}/><div><b>Marketplace notice</b><p>{error}</p></div></div>}
    {!query&&category==="All bots"&&featured.length>0&&<><div className="marketplace-section-heading"><div><span className="eyebrow">HAND-PICKED</span><h2>Cool picks</h2><p className="muted">Useful assistants selected by AgentFlow.</p></div></div><div className="marketplace-grid marketplace-featured-grid">{featured.slice(0,3).map(renderCard)}</div></>}
    {!query&&category==="All bots"&&trending.length>0&&<><div className="marketplace-section-heading"><div><span className="eyebrow">POPULAR DISCOVERIES</span><h2>Trending bots</h2><p className="muted">Curated spotlight picks. Install counts update from saved marketplace activity.</p></div></div><div className="marketplace-grid marketplace-featured-grid">{trending.slice(0,3).map(renderCard)}</div></>}
    <div className="marketplace-section-heading"><div><span className="eyebrow">EXPLORE THE CATALOGUE</span><h2>All assistants</h2><p className="muted">Find the right specialist for your next task.</p></div></div>
    <div className="marketplace-toolbar"><div className="search-box marketplace-search"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search bots, categories or features..."/></div><span className="marketplace-result-count">{filtered.length} bots found</span></div>
    <div className="marketplace-categories">{categories.map(item=><button key={item} onClick={()=>setCategory(item)} className={category===item?"category-active":""}>{item}</button>)}</div>
    {loading?<div className="empty-state"><Bot/><h3>Loading marketplace…</h3><p>Fetching the catalogue from your database.</p></div>:filtered.length?<div className="marketplace-grid">{filtered.map(renderCard)}</div>:<div className="empty-state"><Search size={30}/><h3>No bots found</h3><p>Try another search or choose a different category.</p><button className="secondary" onClick={()=>{setQuery("");setCategory("All bots");}}>Clear filters</button></div>}
  </section></Shell>;
}


function Playground({data}:{data:ReturnType<typeof useDemoData>}){
  const navigate=useNavigate();
  const [query,setQuery]=useState("");
  const filtered=data.bots.filter(bot=>
    (bot.name+" "+bot.description).toLowerCase().includes(query.toLowerCase())
  );

  return <Shell>
    <section className="page">
      <PageHead
        eyebrow="AI PLAYGROUND"
        title="Choose an assistant to test"
        description="Select one of your workspace assistants to open its private preview."
      />
      <div className="marketplace-toolbar">
        <div className="search-box marketplace-search">
          <Search size={17}/>
          <input
            value={query}
            onChange={e=>setQuery(e.target.value)}
            placeholder="Search your assistants..."
          />
        </div>
        <span className="marketplace-result-count">{filtered.length} assistants</span>
      </div>
      {filtered.length ? <div className="marketplace-grid">
        {filtered.map(bot=><article className="marketplace-card" key={bot.id}>
          <div className="marketplace-card-top">
            {bot.marketplace_image_url
              ? <img className="marketplace-bot-image" src={bot.marketplace_image_url} alt={`${bot.name} AI character`}/>
              : <div className="marketplace-bot-image"><Bot size={42}/></div>}
            <span className="marketplace-category">{bot.status}</span>
          </div>
          <div className="marketplace-card-content">
            <h3>{bot.name}</h3>
            <p>{bot.description||"Your AI assistant is ready for configuration."}</p>
          </div>
          <div className="marketplace-card-bottom">
            <span className="marketplace-compute">{bot.language}</span>
            <button className="primary" onClick={()=>navigate(`/bots/${bot.id}`)}>
              Open preview <ArrowUpRight size={14}/>
            </button>
          </div>
        </article>)}
      </div> : <div className="empty-state">
        <Bot size={30}/>
        <h3>{data.bots.length?"No assistants found":"No assistants yet"}</h3>
        <p>{data.bots.length?"Try another search.":"Create an assistant first, then return here to preview it."}</p>
        {!data.bots.length&&<button className="primary" onClick={()=>navigate("/")}>Create chatbot</button>}
      </div>}
    </section>
  </Shell>;
}


function AuthPage({mode}:{mode:"login"|"register"}){
  const [name,setName]=useState("");
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const register=mode==="register";
  async function submit(e:FormEvent){
    e.preventDefault();setBusy(true);setError("");
    try{
      const result=register?await api.register({name,email,password}):await api.login({email,password});
      token.set(result.token);window.location.assign("/");
    }catch(err){setError(err instanceof Error?err.message:"Unable to authenticate");}
    finally{setBusy(false);}
  }
  return <main className="auth-page"><section className="auth-card"><Link to="/" className="logo"><span className="brand"><Sparkles size={17}/></span> RobotBox</Link><p className="eyebrow">YOUR AI WORKSPACE</p><h1>{register?"Create your account":"Welcome back"}</h1><p className="muted">{register?"Sign up to start building and managing your AI assistants.":"Sign in to open your chatbot workspace."}</p><form onSubmit={submit}>
    {register&&<label>Your name<input value={name} onChange={e=>setName(e.target.value)} required minLength={2}/></label>}
    <label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required autoComplete="email"/></label>
    <label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} required minLength={register?10:1} autoComplete={register?"new-password":"current-password"}/>{register&&<small>Use at least 10 characters.</small>}</label>
    {error&&<p className="auth-error">{error}</p>}
    <button className="primary full" disabled={busy}>{busy?"Please wait…":register?"Create account":"Sign in"}</button>
  </form><p className="auth-switch">{register?"Already have an account?":"New to RobotBox?"} <Link to={register?"/login":"/register"}>{register?"Sign in":"Create an account"}</Link></p></section></main>;
}

export default function App(){
  const data=useDemoData();
  if(!token.get())return <Routes><Route path="/register" element={<AuthPage mode="register"/>}/><Route path="*" element={<AuthPage mode="login"/>}/></Routes>;
  if(data.loading)return <div className="loading-screen">Loading your workspace…</div>;
  if(!data.user)return <Routes><Route path="/register" element={<AuthPage mode="register"/>}/><Route path="*" element={<AuthPage mode="login"/>}/></Routes>;
  return <Routes>
    <Route path="/" element={<Dashboard data={data}/>}/>
    <Route path="/settings" element={<BotSettings data={data}/>}/>
    <Route path="/marketplace" element={<Marketplace data={data}/>}/>
    <Route path="/playground" element={<Playground data={data}/>}/>
    <Route path="/help-center" element={<HelpCenter/>}/>
    <Route path="/bots/:id" element={<BotTest data={data}/>}/>
    <Route path="/channels/whatsapp" element={<ChannelPage kind="whatsapp" data={data}/>}/>
    <Route path="/channels/telegram" element={<ChannelPage kind="telegram" data={data}/>}/>
    <Route path="/channels/discord" element={<ChannelPage kind="discord" data={data}/>}/>
    <Route path="/knowledge" element={<Knowledge data={data}/>}/>
    <Route path="/conversations" element={<Conversations data={data}/>}/>
    <Route path="/analytics" element={<Analytics data={data}/>}/>
    <Route path="/billing" element={<Billing data={data}/>}/>
    <Route path="/login" element={<Navigate to="/" replace/>}/>
    <Route path="/register" element={<Navigate to="/" replace/>}/>
    <Route path="*" element={<Navigate to="/" replace/>}/>
  </Routes>;
}
