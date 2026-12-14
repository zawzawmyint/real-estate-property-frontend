import { relay } from "@/features/documents/relay";
async function handle(
  request: Request,
  { params }: { params: Promise<{ path: string[] }> },
) {
  return relay(request, (await params).path);
}
export { handle as POST, handle as GET };
