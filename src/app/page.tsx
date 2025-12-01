import { Suspense } from "react";
import { ChatContainer } from "@/components/chat/chat-container";
import { Loader } from "@/components/ai-elements/loader";

export default function ChatPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-screen items-center justify-center">
          <Loader size={24} />
        </div>
      }
    >
      <ChatContainer />
    </Suspense>
  );
}
