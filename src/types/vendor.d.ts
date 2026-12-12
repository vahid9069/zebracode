declare module 'css-tree' {
  export interface CssNode {
    type: string;
    [key: string]: any;
  }
  export interface Rule extends CssNode {
    type: 'Rule';
    prelude: CssNode;
    block: { children: any };
  }
  export interface Atrule extends CssNode {
    type: 'Atrule';
    name: string;
    prelude: CssNode | null;
    block: { children: any } | null;
  }
  export interface Declaration extends CssNode {
    type: 'Declaration';
    property: string;
    value: CssNode;
    important?: boolean | string;
  }
  export function parse(css: string, options?: Record<string, any>): any;
  export function generate(ast: CssNode, options?: Record<string, any>): string;
  export function walk(ast: CssNode, options: any): void;
}

declare module 'jsonld' {
  const jsonld: {
    compact(input: any, context: any, options?: any): Promise<any>;
    expand(input: any, options?: any): Promise<any>;
    flatten(input: any, context?: any, options?: any): Promise<any>;
    frame(input: any, frame: any, options?: any): Promise<any>;
    normalize(input: any, options?: any): Promise<any>;
    toRDF(input: any, options?: any): Promise<any>;
    fromRDF(input: any, options?: any): Promise<any>;
    [key: string]: any;
  };
  export default jsonld;
}
