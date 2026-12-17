import "@fontsource-variable/geist/index.css";
import "@fontsource-variable/geist-mono/index.css";
import "./styles/index.css";
import { Layout } from "@/components/layout/layout";
import { Router } from "./router";

export default function App() {
  return <Router>{(props) => <Layout>{props.children}</Layout>}</Router>;
}
