// Legacy instructor starter adapter retained for reference.
// Timfy's final research agent uses the OpenAI SDK directly in timfy_agent.mjs.
// This starter function is not part of the final application's execution path.
// See timfy_agent.mjs and practice_coach.mjs for the implemented integrations.
export async function complete(messages, tools = []) {
  throw new Error('Legacy starter adapter is not used by Timfy; run src/timfy_agent.mjs instead.');
}
