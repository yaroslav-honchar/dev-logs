export type ConfigSource = Readonly<Record<string, string | undefined>>;

export interface WebConfig {
  readonly apiUrl: string;
}
