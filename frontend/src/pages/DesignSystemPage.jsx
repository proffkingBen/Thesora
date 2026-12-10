import { useState } from "react";
import Button from "../components/common/Button.jsx";
import Input from "../components/common/Input.jsx";
import Card from "../components/common/Card.jsx";
import Dialog from "../components/common/Dialog.jsx";

export default function DesignSystemPage() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  function fakeLoad() {
    setLoading(true);
    setTimeout(() => setLoading(false), 2000);
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 p-6">
      <h1 className="font-display text-3xl font-bold">Design system</h1>

      <Card className="space-y-4">
        <h2 className="font-semibold">Buttons</h2>
        <div className="flex flex-wrap gap-3">
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Danger</Button>
          <Button loading={loading} onClick={fakeLoad}>
            {loading ? "Saving..." : "Click for loading"}
          </Button>
          <Button disabled>Disabled</Button>
        </div>
      </Card>

      <Card className="space-y-4">
        <h2 className="font-semibold">Inputs</h2>
        <Input
          label="Email address"
          type="email"
          placeholder="you@example.com"
        />
        <Input
          label="With a hint"
          hint="Use your university email."
          placeholder="name@school.ac.ke"
        />
        <Input
          label="With an error"
          error="This field is required"
          defaultValue="oops"
        />
      </Card>

      <Card className="space-y-4">
        <h2 className="font-semibold">Dialog</h2>
        <Button variant="danger" onClick={() => setDialogOpen(true)}>
          Open delete dialog
        </Button>
      </Card>

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title="Delete this paper?"
      >
        <p className="text-slate-600">This action cannot be undone.</p>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setDialogOpen(false)}>
            Cancel
          </Button>
          <Button variant="danger" onClick={() => setDialogOpen(false)}>
            Delete
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
