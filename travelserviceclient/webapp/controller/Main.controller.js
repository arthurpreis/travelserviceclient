sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "training/travelserviceclient/utils/Navigation"
], (Controller, Navigation) => {
    "use strict";

    return Controller.extend("training.travelserviceclient.controller.Main", {
        onInit() {
        },

        onMainTravel: function(){
            Navigation._goToTravel(this)
        },

        onMainBooking: function(){
            console.log("main booking")
            Navigation._goToBooking(this)
        },

        // _goToTravel: function(){
        //     console.log("going to travels page")
        //     const router = this.getOwnerComponent().getRouter();
        //     router.navTo("RouteTravel", {});    
        // },

        // _goToBooking: function(){
        //     const router = this.getOwnerComponent().getRouter();
        //     router.navTo("RouteBooking", {});    
        // }
    });
});