import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Messages } from "@/lib/i18n/messages";

vi.mock("../actions", () => ({
  changeLocationStatus: vi.fn(),
  createLocation: vi.fn(),
  updateLocation: vi.fn(),
}));

import { LocationManager } from "./location-manager";

const messages = {
  providerLocationManage: "管理地点",
  providerLocations: "地点",
  providerLocationCreate: "添加地点",
  providerLocationLoadError: "无法加载地点。",
  tryAgain: "重试",
  providerLocationsEmpty: "目前还没有公开地点。",
  providerLocationName: "地点名称",
  providerLocationNameHelp: "请输入清晰的公开名称。",
  providerLocationAddressLine1: "地址第 1 行",
  providerLocationAddressLine2: "地址第 2 行",
  providerLocationCity: "城市",
  providerLocationRegion: "省或地区",
  providerLocationPostalCode: "邮政编码",
  providerLocationCountry: "国家或地区",
  providerLocationMakeDefault: "设为默认",
  providerLocationSave: "保存地点",
  providerLocationSaved: "地点已保存。",
  providerLocationConflict: "发生冲突。",
  providerLocationSaveError: "无法保存地点。",
  providerLocationStatus: "状态",
  providerLocationDefault: "默认地点",
  providerLocationEdit: "编辑地点",
  providerLocationDeactivate: "停用",
  providerLocationActivate: "启用",
} as unknown as Messages;

describe("LocationManager", () => {
  afterEach(cleanup);
  it("distinguishes load failure from the truthful empty state", () => {
    render(
      <LocationManager
        providerId="provider-1"
        locations={[]}
        error
        messages={messages}
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("无法加载地点。");
    expect(screen.queryByText("目前还没有公开地点。")).not.toBeInTheDocument();
  });

  it("uses localized accessible address labels", () => {
    render(
      <LocationManager
        providerId="provider-1"
        locations={[]}
        error={false}
        messages={messages}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "添加地点" }));
    expect(screen.getByLabelText("地址第 1 行")).toBeInTheDocument();
    expect(screen.getByLabelText("邮政编码")).toBeInTheDocument();
  });
});
