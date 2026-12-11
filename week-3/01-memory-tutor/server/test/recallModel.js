import { FakeLlm } from "../../../../shared/test/fakeLlm.js";

// A stand-in "model" that can only know what is in the messages it receives, like a real stateless LLM.
// It answers "which language" questions from earlier user messages, otherwise gives a canned explanation.
export function recallModel() {
  const llm = new FakeLlm();
  llm.invoke = async function (messages) {
    this.calls.push(messages.map((m) => ({ role: m.role, content: m.content })));
    const current = messages.at(-1).content;
    if (/which language/i.test(current)) {
      const said = messages.slice(1, -1).filter((m) => m.role === "user").map((m) => m.content.match(/preferred language is (\w+)/i)?.[1]).filter(Boolean);
      return { text: said.length ? `Your preferred language is ${said.at(-1)}.` : "I don't know: you haven't told me in this conversation." };
    }
    if (/previous example/i.test(current)) {
      const prev = messages.slice(1, -1).filter((m) => m.role === "assistant").at(-1);
      return { text: prev ? `Simpler version of: "${prev.content.slice(0, 40)}"` : "There is no previous example in this conversation." };
    }
    return { text: `Explanation #${this.calls.length}: a closure keeps access to variables from where it was created.` };
  };
  return llm;
}
