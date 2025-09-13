'use server';
/**
 * @fileOverview An AI flow to suggest tasks based on a user's goal.
 * 
 * - suggestTasks - A function that suggests tasks.
 * - SuggestTasksInput - The input type for the suggestTasks function.
 * - SuggestTasksOutput - The return type for the suggestTasks function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';

const SuggestTasksInputSchema = z.object({
    goal: z.string().describe('The overall goal the user wants to accomplish.'),
});
export type SuggestTasksInput = z.infer<typeof SuggestTasksInputSchema>;

const SuggestTasksOutputSchema = z.object({
    suggestions: z.array(z.string()).describe('A list of 3-5 suggested tasks to help achieve the goal.'),
});
export type SuggestTasksOutput = z.infer<typeof SuggestTasksOutputSchema>;

export async function suggestTasks(input: SuggestTasksInput): Promise<SuggestTasksOutput> {
    return suggestTasksFlow(input);
}

const prompt = ai.definePrompt({
    name: 'suggestTasksPrompt',
    input: { schema: SuggestTasksInputSchema },
    output: { schema: SuggestTasksOutputSchema },
    prompt: `You are a productivity assistant. Based on the user's goal, suggest a list of 3-5 actionable tasks to help them get started.

Goal: {{{goal}}}

Provide your answer in the format requested.`,
});


const suggestTasksFlow = ai.defineFlow(
    {
        name: 'suggestTasksFlow',
        inputSchema: SuggestTasksInputSchema,
        outputSchema: SuggestTasksOutputSchema,
    },
    async (input) => {
        const { output } = await prompt(input);
        return output!;
    }
);
