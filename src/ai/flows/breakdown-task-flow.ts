'use server';
/**
 * @fileOverview An AI flow to break down a task into smaller subtasks.
 *
 * - breakdownTask - A function that breaks down a task.
 * - BreakdownTaskInput - The input type for the breakdownTask function.
 * - BreakdownTaskOutput - The return type for the breakdownTask function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';

const BreakdownTaskInputSchema = z.object({
  task: z.string().describe('The task to break down into subtasks.'),
});
export type BreakdownTaskInput = z.infer<typeof BreakdownTaskInputSchema>;

const BreakdownTaskOutputSchema = z.object({
  subtasks: z
    .array(z.string())
    .describe('A list of 3-5 actionable subtasks for the given task.'),
});
export type BreakdownTaskOutput = z.infer<typeof BreakdownTaskOutputSchema>;

export async function breakdownTask(
  input: BreakdownTaskInput
): Promise<BreakdownTaskOutput> {
  return breakdownTaskFlow(input);
}

const prompt = ai.definePrompt({
  name: 'breakdownTaskPrompt',
  input: { schema: BreakdownTaskInputSchema },
  output: { schema: BreakdownTaskOutputSchema },
  prompt: `You are a productivity assistant. A user wants to break down a larger task into smaller, actionable subtasks.

Task: {{{task}}}

Generate a list of 3-5 subtasks to help the user accomplish this.`,
});

const breakdownTaskFlow = ai.defineFlow(
  {
    name: 'breakdownTaskFlow',
    inputSchema: BreakdownTaskInputSchema,
    outputSchema: BreakdownTaskOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
