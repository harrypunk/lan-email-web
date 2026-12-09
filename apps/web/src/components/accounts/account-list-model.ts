import type { MailAccount } from "@lan-mail/email-core";
import type { MouseEventHandler } from "react";

export type AccountActionHandler = MouseEventHandler<HTMLButtonElement>;
export type AccountSelectHandler = (accountId: string) => void;

export type AccountListViewProps =
	| { status: "loading"; onAdd: AccountActionHandler }
	| {
			status: "error";
			onAdd: AccountActionHandler;
			onRetry: AccountActionHandler;
	  }
	| {
			status: "ready";
			onAdd: AccountActionHandler;
			accounts: readonly MailAccount[];
			selectedId?: string;
			onSelect: AccountSelectHandler;
			onDelete: AccountActionHandler;
	  };
