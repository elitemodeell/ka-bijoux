CREATE TABLE "customer_push_devices" (
    "token" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "customer_push_devices_pkey" PRIMARY KEY ("token"),
    CONSTRAINT "customer_push_devices_customerId_fkey"
      FOREIGN KEY ("customerId") REFERENCES "customers"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "customer_push_devices_customerId_idx" ON "customer_push_devices"("customerId");

ALTER TABLE "customer_push_devices" ENABLE ROW LEVEL SECURITY;

-- Only the server-side database role manages device registrations.
REVOKE ALL ON TABLE "customer_push_devices" FROM PUBLIC, anon, authenticated;
