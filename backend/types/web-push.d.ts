declare module "web-push" {
  const webpush: {
    sendNotification(subscription: { endpoint: string; keys: { p256dh: string; auth: string } }, payload: string, options: { TTL: number; timeout: number; topic: string; vapidDetails: { subject: string; publicKey: string; privateKey: string } }): Promise<{statusCode: number}>;
    generateVAPIDKeys(): { publicKey: string; privateKey: string };
  };
  export default webpush;
}
