"use client";

import { PlusIcon } from "lucide-react";

import { Button } from "../../../shared/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "../../../shared/ui/dialog";
import { MemberCreateForm } from "./member-create-form";

// The form is mounted only while the dialog is open, so a reopened dialog starts empty.
export const MemberCreateButton = () => {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button type="button" variant="ghost" className="h-8">
          <PlusIcon aria-hidden="true" />
          Add member
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add a member</DialogTitle>
          <DialogDescription>
            A name of up to 40 characters. Similar names are shown before anything is added.
          </DialogDescription>
        </DialogHeader>
        <MemberCreateForm label="Name" />
      </DialogContent>
    </Dialog>
  );
};
