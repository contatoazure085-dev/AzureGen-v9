import { GoogleGenAI, Type, Schema } from "@google/genai";
import { BudgetItem, ProjectPlan } from "../types";

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// -- Schemas --

const budgetItemSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    description: { type: Type.STRING },
    unit: { type: Type.STRING },
    unitPrice: { type: Type.NUMBER, description: "Estimated unit price in BRL" },
    notes: { type: Type.STRING, description: "Brief explanation of the pricing source" }
  },
  required: ["description", "unit", "unitPrice"]
};

const budgetListSchema: Schema = {
  type: Type.ARRAY,
  items: budgetItemSchema
};

const scheduleTaskSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    id: { type: Type.STRING },
    name: { type: Type.STRING },
    startWeek: { type: Type.INTEGER },
    durationWeeks: { type: Type.INTEGER },
    progress: { type: Type.INTEGER, description: "Always 0 for new plans" }
  },
  required: ["name", "startWeek", "durationWeeks"]
};

const financialPointSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    week: { type: Type.INTEGER },
    projectedCost: { type: Type.NUMBER },
    actualCost: { type: Type.NUMBER, description: "Always 0 for new plans" }
  },
  required: ["week", "projectedCost"]
};

const projectPlanSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    schedule: { type: Type.ARRAY, items: scheduleTaskSchema },
    financials: { type: Type.ARRAY, items: financialPointSchema },
    riskAnalysis: { type: Type.STRING, description: "A markdown report of risks and suggestions" }
  },
  required: ["schedule", "financials", "riskAnalysis"]
};


// -- Service Functions --

export const estimateSeinfraPrices = async (items: BudgetItem[]): Promise<BudgetItem[]> => {
  const itemDescriptions = items.map(i => `${i.quantity} ${i.unit} de ${i.description}`).join('\n');
  
  const prompt = `
    You are an expert Civil Engineer in Ceará, Brazil.
    Using the SEINFRA (Secretaria da Infraestrutura do Ceará) official table, estimate the Unit Price (Preço Unitário) for the following construction items.
    If the exact item is not in SEINFRA, use the closest equivalent from the official table.
    Return the result as a JSON array.

    Items to estimate:
    ${itemDescriptions}
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: budgetListSchema
      }
    });

    const data = JSON.parse(response.text || "[]");
    
    // Merge results back into original items
    return items.map((item, index) => {
      const estimated = data[index];
      if (!estimated) return item;
      return {
        ...item,
        unitPrice: estimated.unitPrice,
        totalPrice: estimated.unitPrice * item.quantity,
        source: 'SEINFRA-CE',
        notes: estimated.notes
      };
    });
  } catch (error) {
    console.error("SEINFRA Estimation failed:", error);
    throw error;
  }
};

export const estimateMarketPrices = async (items: BudgetItem[]): Promise<BudgetItem[]> => {
  const itemDescriptions = items.map(i => `${i.quantity} ${i.unit} de ${i.description}`).join('\n');
  
  const prompt = `
    You are a construction procurement specialist in Fortaleza, Ceará.
    Estimate the current 'market price' (preço de balcão/praticado) for these items in Fortaleza hardware stores and suppliers.
    These prices are often different from official government tables.
    Return the result as a JSON array.

    Items:
    ${itemDescriptions}
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: budgetListSchema
      }
    });

    const data = JSON.parse(response.text || "[]");
    
    return items.map((item, index) => {
      const estimated = data[index];
      if (!estimated) return item;
      return {
        ...item,
        unitPrice: estimated.unitPrice,
        totalPrice: estimated.unitPrice * item.quantity,
        source: 'Mercado-Fortal',
        notes: estimated.notes
      };
    });
  } catch (error) {
    console.error("Market Estimation failed:", error);
    throw error;
  }
};

export const optimizeBudget = async (items: BudgetItem[]): Promise<BudgetItem[]> => {
  const budgetJson = JSON.stringify(items.map(i => ({ desc: i.description, price: i.unitPrice, qty: i.quantity })));
  
  const prompt = `
    Analyze this construction budget for a project in Ceará.
    Suggest strategic reductions to make the budget more competitive for a bidding process (Licitação/Concorrência).
    Suggest alternative materials, optimized quantities, or better negotiation targets.
    Update the unit prices to the target competitive price.
    In the 'notes' field, explain strictly WHY the reduction is possible (e.g., "bulk purchase", "alternative brand").

    Current Budget:
    ${budgetJson}
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview', // Using Pro for reasoning
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: budgetListSchema
      }
    });

    const data = JSON.parse(response.text || "[]");

    return items.map((item, index) => {
      const estimated = data[index];
      if (!estimated) return item;
      return {
        ...item,
        unitPrice: estimated.unitPrice,
        totalPrice: estimated.unitPrice * item.quantity,
        source: 'Otimizado',
        notes: estimated.notes
      };
    });
  } catch (error) {
    console.error("Optimization failed:", error);
    throw error;
  }
};

export const generateProjectPlan = async (items: BudgetItem[]): Promise<ProjectPlan> => {
  const budgetSummary = items.map(i => `${i.quantity} ${i.unit} - ${i.description} (Total: R$${i.totalPrice})`).join('\n');

  const prompt = `
    Based on the following construction budget items, generate a Project Management Plan.
    1. Create a Physical Schedule (Gantt) breaking the work into logical tasks with start week and duration.
    2. Create a Financial Schedule (Cash Flow) estimating spending per week.
    3. Write a Risk Analysis report.

    Budget Items:
    ${budgetSummary}
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: projectPlanSchema
      }
    });

    return JSON.parse(response.text || "{}") as ProjectPlan;
  } catch (error) {
    console.error("Plan generation failed:", error);
    throw error;
  }
};

export const replanProject = async (currentPlan: ProjectPlan, setback: string): Promise<ProjectPlan> => {
  const planJson = JSON.stringify(currentPlan);

  const prompt = `
    You are a Senior Project Manager. A setback has occurred in the construction site.
    
    Setback Description: "${setback}"
    
    Current Plan (JSON):
    ${planJson}

    Task:
    1. Adjust the Schedule (Gantt) to account for the delay.
    2. Adjust the Financial Flow if costs shift.
    3. Update the Risk Analysis/Report explaining the solution found and the impact.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: projectPlanSchema
      }
    });

    return JSON.parse(response.text || "{}") as ProjectPlan;
  } catch (error) {
    console.error("Replanning failed:", error);
    throw error;
  }
};