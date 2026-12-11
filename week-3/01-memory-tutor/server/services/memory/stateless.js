// Milestone 1: no memory at all. The model only ever sees the system prompt and the current question.
export function createStatelessMemory() {
  return {
    mode: "stateless",
    getHistory: () => [],
    appendTurn: () => {},
    clear: () => {},
  };
}
