// Stand-in for the LangChain chat model: same `invoke(messages)` shape, scripted replies.
// Every call's messages are recorded so tests can assert on exactly what the model was given.
// A reply can be a string, an Error (thrown) or a function(messages) returning a string.
export class FakeLlm {
  constructor(replies = []) {
    this.replies = [...replies];
    this.calls = [];
  }
  queue(...replies) {
    this.replies.push(...replies);
    return this;
  }
  async invoke(messages) {
    this.calls.push(messages.map((m) => ({ role: m.role, content: m.content })));
    let next = this.replies.length ? this.replies.shift() : "ok";
    if (typeof next === "function") next = await next(messages);
    if (next instanceof Error) throw next;
    return { text: next, content: next };
  }
}
