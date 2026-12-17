import type { Component } from "solid-js";
import Toast from "./toast";
import OTPField from "./otp-field";
import NumberField from "./number-field";
import Combobox from "./combobox";
import Autocomplete from "./autocomplete";
import DirectionProvider from "./direction-provider";
import Progress from "./progress";
import Select from "./select";
import Dialog from "./dialog";
import AlertDialog from "./alert-dialog";
import Drawer from "./drawer";
import ScrollArea from "./scroll-area";
import Slider from "./slider";
import Avatar from "./avatar";
import Toolbar from "./toolbar";
import ToggleGroup from "./toggle-group";
import Toggle from "./toggle";
import Tabs from "./tabs";
import Accordion from "./accordion";
import Collapsible from "./collapsible";
import Button from "./button";
import Menu from "./menu";
import MenuExtras from "./menu-extras";
import ContextMenu from "./context-menu";
import MenubarFixture from "./menubar";
import Checkbox from "./checkbox";
import CheckboxGroup from "./checkbox-group";
import Field from "./field";
import Fieldset from "./fieldset";
import Form from "./form";
import Input from "./input";
import Radio from "./radio";
import RadioGroup from "./radio-group";
import Switch from "./switch";
import Popover from "./popover";
import Tooltip from "./tooltip";
import PreviewCard from "./preview-card";
import NavigationMenu from "./navigation-menu";
import PopupExtras from "./popup-extras";
import PopupParity from "./popup-parity";
import NavigationMenuNested from "./navigation-menu-nested";
import PositionerShift from "./positioner-shift";
import MenuModal from "./menu-modal";
import ControlledTriggers from "./controlled-triggers";
import ComboboxPopup from "./combobox-popup";
import Teardown from "./teardown";

export const fixtures: Record<string, Component> = {
  toast: Toast,
  "otp-field": OTPField,
  "number-field": NumberField,
  combobox: Combobox,
  autocomplete: Autocomplete,
  "direction-provider": DirectionProvider,
  progress: Progress,
  select: Select,
  dialog: Dialog,
  "alert-dialog": AlertDialog,
  drawer: Drawer,
  "scroll-area": ScrollArea,
  slider: Slider,
  avatar: Avatar,
  toolbar: Toolbar,
  "toggle-group": ToggleGroup,
  toggle: Toggle,
  tabs: Tabs,
  accordion: Accordion,
  collapsible: Collapsible,
  button: Button,
  menu: Menu,
  "menu-extras": MenuExtras,
  "context-menu": ContextMenu,
  menubar: MenubarFixture,
  checkbox: Checkbox,
  "checkbox-group": CheckboxGroup,
  field: Field,
  fieldset: Fieldset,
  form: Form,
  input: Input,
  radio: Radio,
  "radio-group": RadioGroup,
  switch: Switch,
  popover: Popover,
  tooltip: Tooltip,
  "preview-card": PreviewCard,
  "navigation-menu": NavigationMenu,
  "popup-extras": PopupExtras,
  "popup-parity": PopupParity,
  "navigation-menu-nested": NavigationMenuNested,
  "positioner-shift": PositionerShift,
  "menu-modal": MenuModal,
  "controlled-triggers": ControlledTriggers,
  "combobox-popup": ComboboxPopup,
  teardown: Teardown,
};
