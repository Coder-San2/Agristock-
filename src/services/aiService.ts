const requestAiEndpoint = async (endpoint: string, payload: unknown): Promise<string> => {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      data && typeof data.error === 'string'
        ? data.error
        : `Request failed with status ${response.status}.`;
    throw new Error(message);
  }

  if (!data || typeof data.text !== 'string' || !data.text.trim()) {
    throw new Error('Received an empty response from the AI service.');
  }

  return data.text;
};

export const analyzeCustomerData = async (customerData: unknown, salesHistory: unknown[]) => {
  return requestAiEndpoint('/api/ai/customer-analysis', {
    customerData,
    salesHistory,
  });
};

export const analyzeStockTrends = async (inventory: unknown[], salesData: unknown[]) => {
  return requestAiEndpoint('/api/ai/stock-trends', {
    inventory,
    salesData,
  });
};
