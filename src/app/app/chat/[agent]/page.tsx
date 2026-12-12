import { notFound } from "next/navigation";
import { ChatThread } from "@/components/chat-thread";
import { agentById } from "@/lib/agents";

export default async function AgentChatPage({ params }: PageProps<"/app/chat/[agent]">) {
  const { agent: id } = await params;
  const agent = agentById(id);
  if (!agent) notFound();
  const { persona: _persona, ...view } = agent;
  return <ChatThread agent={view} />;
}
