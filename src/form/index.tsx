import type { JSX } from "@solidjs/web";
import { createEffect, createSignal, omit } from "solid-js";
import type { ValidationMode as FieldValidationMode } from "../internals/field";
import {
  FormContext,
  type FormErrors,
  type FormField,
  type FormValues,
} from "../internals/form";
import { renderElement, type BaseProps } from "../internals/render";
import { eventDetails, type ChangeEventDetails } from "../internals/state";

export type FormActions = { validate: (fieldName?: string) => void };

export type FormProps<Shape extends FormValues = FormValues> = Omit<
  JSX.FormHTMLAttributes<HTMLFormElement>,
  "class" | "style" | "onSubmit"
> &
  BaseProps<Form.State> & {
    validationMode?: FieldValidationMode;
    errors?: FormErrors;
    onSubmit?: (event: SubmitEvent) => void;
    onFormSubmit?: (values: Shape, details: Form.SubmitEventDetails) => void;
    actionsRef?:
      | { current: FormActions | null }
      | ((actions: FormActions) => void);
  };

const comesBefore = (node: Node, reference: Node) => {
  const position = node.compareDocumentPosition(reference);
  return (
    (position & Node.DOCUMENT_POSITION_DISCONNECTED) === 0 &&
    (position & Node.DOCUMENT_POSITION_FOLLOWING) !== 0
  );
};

/** A native form element with consolidated error handling. */
export function Form<Shape extends FormValues = FormValues>(
  props: FormProps<Shape>,
) {
  const rest = omit(
    props,
    "validationMode",
    "errors",
    "onSubmit",
    "onFormSubmit",
    "actionsRef",
  );
  const fields = new Set<FormField>();
  const [element, setElement] = createSignal<HTMLFormElement>();
  const [errors, setErrors] = createSignal<FormErrors>(
    () => props.errors ?? {},
  );
  let submits = 0;
  let submitted = false;

  const values = () => {
    const result: FormValues = {};
    for (const field of fields) {
      const name = field.name();
      if (name && !field.disabled()) result[name] = field.value();
    }
    return result;
  };

  const focusFirstInvalid = () => {
    let invalid = false;
    let first: HTMLElement | undefined;
    for (const field of fields) {
      if (field.disabled() || field.valid() !== false) continue;
      invalid = true;
      const control = field.focusTarget();
      if (control && (!first || comesBefore(control, first))) first = control;
    }
    first?.focus();
    if (first instanceof HTMLInputElement) first.select();
    return invalid;
  };

  createEffect(
    () => props.actionsRef,
    (ref) => {
      const actions: FormActions = {
        validate: (fieldName) => {
          for (const field of fields)
            if (!fieldName || field.name() === fieldName) field.validate();
        },
      };
      if (typeof ref === "function") ref(actions);
      else if (ref) ref.current = actions;
    },
  );

  createEffect(errors, () => {
    if (!submitted) return;
    submitted = false;
    // Server errors arrive after submit, focus the first field they mark.
    queueMicrotask(focusFirstInvalid);
  });

  const context: FormContext = {
    errors,
    clearErrors: (name) => {
      if (!name) return;
      setErrors((current) => {
        if (!Object.hasOwn(current, name)) return current;
        const next = { ...current };
        delete next[name];
        return next;
      });
    },
    validationMode: () => props.validationMode ?? "onSubmit",
    submitCount: () => submits,
    element,
    register: (field) => {
      fields.add(field);
      return () => fields.delete(field);
    },
    values,
  };

  return (
    <FormContext value={context}>
      {renderElement("form", rest, {
        state: {},
        props: {
          ref: setElement,
          noValidate: true,
          onSubmit: (event: SubmitEvent) => {
            submits++;
            for (const field of fields) if (!field.disabled()) field.validate();
            if (focusFirstInvalid()) {
              event.preventDefault();
              return;
            }
            submitted = true;
            props.onSubmit?.(event);
            if (!props.onFormSubmit) return;
            event.preventDefault();
            // Field values are unknown at runtime, the caller declares their shape.
            props.onFormSubmit(values() as Shape, eventDetails("none", event));
          },
        },
      })}
    </FormContext>
  );
}

export namespace Form {
  export type Props<Shape extends FormValues = FormValues> = FormProps<Shape>;
  export type State = Record<string, never>;
  export type Actions = FormActions;
  export type ValidationMode = FieldValidationMode;
  export type SubmitEventReason = "none";
  export type SubmitEventDetails = ChangeEventDetails<"none">;
  export type Values<Shape extends FormValues = FormValues> = Shape;
}
