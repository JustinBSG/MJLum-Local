require 'json'

package = JSON.parse(File.read(File.join(__dir__, '..', '..', 'package.json')))

Pod::Spec.new do |s|
  s.name           = 'MjlumTvDisplay'
  s.version        = package['version']
  s.summary        = 'Local Expo native module for MJLum wireless TV display (AirPlay / Miracast / Local LAN).'
  s.homepage       = 'https://github.com/JustinBSG/MJLum-Local'
  s.license        = 'MIT'
  s.author         = 'JustinBSG'
  s.platforms      = { :ios => '16.0' }
  s.source         = { :git => '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.frameworks     = 'AVKit', 'WebKit', 'UIKit', 'Network', 'AuthenticationServices'
  s.source_files   = '**/*.{h,m,mm,swift}'
end
