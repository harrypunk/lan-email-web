import type { ProvisionMailAccountInput } from "@lan-mail/email-core";
import { Plus, X } from "lucide-react";
import type { SubmitEvent } from "react";
import { Button } from "#/components/ui/button";
import { Spinner } from "#/components/ui/spinner";

export type AccountFormStatus = "ready" | "saving" | "error";

export interface AccountFormViewProps {
	status: AccountFormStatus;
	onSubmit: (input: ProvisionMailAccountInput) => void;
	onCancel: () => void;
}

type AccountField = {
	name: "email" | "username" | "password";
	label: string;
	type: "email" | "text" | "password";
	autoComplete?: string;
};

const accountFields: AccountField[] = [
	{ name: "email", label: "Email", type: "email", autoComplete: "email" },
	{
		name: "username",
		label: "Username",
		type: "text",
		autoComplete: "username",
	},
	{
		name: "password",
		label: "Password",
		type: "password",
		autoComplete: "new-password",
	},
];

const inputClassName =
	"w-full rounded-xl border border-[var(--line)] bg-[var(--chip-bg)] px-3 py-2 text-sm text-[var(--sea-ink)] outline-none focus:ring-2 focus:ring-[var(--lagoon)] disabled:opacity-60";

export function AccountFormView(props: AccountFormViewProps) {
	const isSaving = props.status === "saving";

	function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
		event.preventDefault();
		if (isSaving) {
			return;
		}
		const form = new FormData(event.currentTarget);
		props.onSubmit(readAccountInput(form));
	}

	return (
		<form
			className="island-shell space-y-4 rounded-2xl p-4"
			onSubmit={handleSubmit}
			aria-label="Add account"
			aria-busy={isSaving}
		>
			<div className="flex items-center justify-between gap-3">
				<h2 className="m-0 text-base font-semibold">Add account</h2>
				<Button
					type="button"
					variant="ghost"
					size="icon"
					onClick={props.onCancel}
					disabled={isSaving}
					aria-label="Cancel account setup"
				>
					<X className="h-4 w-4" aria-hidden="true" />
				</Button>
			</div>

			{accountFields.map((field) => (
				<AccountTextField key={field.name} field={field} disabled={isSaving} />
			))}
			<ServerFields protocol="imap" disabled={isSaving} />
			<ServerFields protocol="smtp" disabled={isSaving} />

			{props.status === "error" && (
				<p role="alert" className="m-0 text-sm text-[var(--sea-ink-soft)]">
					The account could not be added. Check the settings and try again.
				</p>
			)}

			<div className="flex justify-end">
				<Button type="submit" disabled={isSaving}>
					{isSaving && <Spinner label="Adding account" />}
					{!isSaving && <Plus className="h-4 w-4" aria-hidden="true" />}
					{isSaving ? "Adding…" : "Add account"}
				</Button>
			</div>
		</form>
	);
}

function AccountTextField({
	field,
	disabled,
}: {
	field: AccountField;
	disabled: boolean;
}) {
	const id = `account-${field.name}`;
	return (
		<div className="space-y-1">
			<label htmlFor={id} className="text-sm font-semibold">
				{field.label}
			</label>
			<input
				id={id}
				name={field.name}
				type={field.type}
				autoComplete={field.autoComplete}
				required
				disabled={disabled}
				className={inputClassName}
			/>
		</div>
	);
}

function ServerFields({
	protocol,
	disabled,
}: {
	protocol: "imap" | "smtp";
	disabled: boolean;
}) {
	const title = protocol.toUpperCase();
	return (
		<fieldset className="space-y-3 rounded-xl border border-[var(--line)] p-3">
			<legend className="px-1 text-sm font-semibold">{title} server</legend>
			<div className="space-y-1">
				<label htmlFor={`${protocol}-host`} className="text-sm font-semibold">
					{title} host
				</label>
				<input
					id={`${protocol}-host`}
					name={`${protocol}Host`}
					required
					disabled={disabled}
					className={inputClassName}
				/>
			</div>
			<div className="space-y-1">
				<label htmlFor={`${protocol}-port`} className="text-sm font-semibold">
					{title} port
				</label>
				<input
					id={`${protocol}-port`}
					name={`${protocol}Port`}
					type="number"
					min={1}
					max={65_535}
					required
					disabled={disabled}
					className={inputClassName}
				/>
			</div>
			<label className="flex items-start gap-2 text-sm">
				<input
					name={`${protocol}Secure`}
					type="checkbox"
					aria-label={`${title} uses implicit TLS`}
					defaultChecked={true}
					disabled={disabled}
				/>
				<span>
					{title} uses implicit TLS
					<span className="block text-xs text-[var(--sea-ink-soft)]">
						Disable only for plaintext on a trusted isolated LAN. No STARTTLS.
					</span>
				</span>
			</label>
		</fieldset>
	);
}

function readAccountInput(form: FormData): ProvisionMailAccountInput {
	return {
		email: readText(form, "email"),
		username: readText(form, "username"),
		password: readText(form, "password"),
		imapHost: readText(form, "imapHost"),
		imapPort: readPort(form, "imapPort"),
		imapSecure: readChecked(form, "imapSecure"),
		smtpHost: readText(form, "smtpHost"),
		smtpPort: readPort(form, "smtpPort"),
		smtpSecure: readChecked(form, "smtpSecure"),
	};
}

function readText(form: FormData, name: string): string {
	return String(form.get(name) ?? "");
}

function readPort(form: FormData, name: string): number {
	return Number(form.get(name));
}

function readChecked(form: FormData, name: string): boolean {
	return form.get(name) === "on";
}
