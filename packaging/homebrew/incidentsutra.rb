class Incidentsutra < Formula
  desc "Offline incident timeline and advisory snapshot"
  homepage "https://github.com/shahvatsalofficial/IncidentSutra-AI"
  url "https://github.com/shahvatsalofficial/IncidentSutra-AI/releases/download/v0.6.8/incidentsutra-macos-x64.zip"
  sha256 "3f1fe25a08a13c8a95860ccaf77053104b1a8a9c693d150d6d4e850a2693db12"
  license "Apache-2.0"
  depends_on "node"

  def install
    libexec.install Dir["*"]
    bin.install_symlink libexec/"incidentsutra"
  end
end
