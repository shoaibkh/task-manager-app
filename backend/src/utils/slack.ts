type SlackPayload = {
  title: string;
  status: string;
  dueDate: string;
  createdBy: string;
};

export async function sendSlackNotification(payload: SlackPayload) {
  const webhookUrl = process.env.SLACK_WEBHOOK_URL;
  if (!webhookUrl) return;

  const body = {
    text:
      `*New Task Created*\n` +
      `• Title: ${payload.title}\n` +
      `• Status: ${payload.status}\n` +
      `• Due Date: ${payload.dueDate}\n` +
      `• Created By: ${payload.createdBy}`,
  };

  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const text = await response.text();
      console.error('Slack webhook failed:', response.status, text);
    }
  } catch (error) {
    console.error('Slack webhook error:', error);
  }
}
