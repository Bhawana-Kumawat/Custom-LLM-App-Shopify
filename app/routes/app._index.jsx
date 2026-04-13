import { useEffect,useState } from "react";
import { useFetcher, useLoaderData } from "react-router";
import { useAppBridge } from "@shopify/app-bridge-react";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { authenticate } from "../shopify.server";

export const loader = async ({ request }) => {
  await authenticate.admin(request);
  return {  message: "Hello, World!" };
};

export default function AIChatbot(){
 
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);

    // ✅ Button function
  const aichatbhotbtn = async () => {
    console.log("Button clicked");
    console.log("Question:", question);
    console.log("Answer:", answer);
    if (!question) return;

    setLoading(true);

    try {
      const res = await fetch("/api/ask-ai", {
        method: "POST",
        body: new URLSearchParams({ question }),
      });

      const result = await res.json();
      setAnswer(result.answer);
    } catch (err) {
      setAnswer("Something went wrong ❌");
    }

    setLoading(false);
  };


  return(
    <card>
      <s-page heading="🤖 AI Store Assistant" inline-size="small">
        <s-section>
          <s-stack gap="base">
            <s-text>Welcome to Shopify AI Assistant 🚀</s-text>
            <s-text-field value={question}
              onInput={(e) => setQuestion(e.target.value)} placeholder="Ask Anything About Your Store"></s-text-field>
                       
            <s-button onClick={aichatbhotbtn} variant="primary">
              {loading ? "Loading..." : "Send"}
            </s-button>

            {answer && (
              <s-text>
                <strong>Answer:</strong> {answer}
              </s-text>
            )}
          </s-stack>
        </s-section>
      </s-page>
    </card>
  );
}
