sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel"
], function (Controller, JSONModel) {
    "use strict";

    return Controller.extend("training.travelserviceclient.controller.Booking", {
        onInit() {
            const oViewModel = new JSONModel({
                hasSelection: false,
                showHint: true,
                loadedText: "Loading bookings...",
                editMode: false
            });

            const oDraftModel = new JSONModel({
                bookingNo: "",
                passenger: "",
                serviceType: "",
                provider: "",
                status: "",
                amount: "",
                currency: ""
            })

            this.getView().setModel(oDraftModel, "draft")
            this.getView().setModel(oViewModel, "view");
        },

        onQueryChange: function () {
            this._applyServerQuery();
        },

        _applyServerQuery: function () {
            const sPassenger = this.byId("passengerSearch")
                .getValue()
                .trim();
            const sService = this.byId("serviceTypeSelect").getSelectedKey();
            const sOrderBy = this.byId("sortSelect").getSelectedKey();

            const aFilters = [];

            if (sService !== "All") {
                aFilters.push("serviceType eq '" + sService + "'");
            }

            if (sPassenger) {
                // OData string literals escape an apostrophe by doubling it.
                const sSafePassenger = sPassenger.replaceAll("'", "''");
                aFilters.push(
                    "contains(passenger,'" + sSafePassenger + "')"
                );
            }

            // The previously selected row may disappear after filtering.
            this.byId("detailPanel").setBindingContext(null);
            const oViewModel = this.getView().getModel("view");
            oViewModel.setProperty("/hasSelection", false);
            oViewModel.setProperty("/showHint", true);

            const oListBinding = this.byId("bookingList")
                .getBinding("items");

            // Changing OData V4 binding parameters triggers a fresh read.
            // undefined REMOVES the $filter when all filters are cleared.
            oListBinding.changeParameters({
                "$filter": aFilters.length ? aFilters.join(" and ") : undefined,
                "$orderby": sOrderBy
            });
        },

        onReset: function () {
            this.byId("passengerSearch").setValue("");
            this.byId("serviceTypeSelect").setSelectedKey("All");
            this.byId("sortSelect").setSelectedKey("bookingNo asc");
            this._applyServerQuery();
        },

        onListUpdateFinished: function () {
            // With growing enabled, this is the number CURRENTLY loaded,
            // not necessarily the total number on the backend.
            const iLoaded = this.byId("bookingList").getItems().length;
            this.getView().getModel("view").setProperty(
                "/loadedText",
                "Currently displayed: " + iLoaded + " booking(s)"
            );
        },

        onBookingPress: function (oEvent) {
            const oBookingContext = oEvent.getSource().getBindingContext();

            // Give the detail Panel the SAME entity context as the row.
            // Its relative bindings now resolve to this Booking.
            this.byId("detailPanel").setBindingContext(oBookingContext);

            const oViewModel = this.getView().getModel("view");
            const oDraftModel = this.getView().getModel("draft");
            
            oViewModel.setProperty("/hasSelection", true);
            oViewModel.setProperty("/showHint", false);

            const oBooking =  oEvent.getSource().getBindingContext().getObject();

            oDraftModel.setData({
                bookingNo: oBooking.bookingNo,
                passenger: oBooking.passenger,
                serviceType: oBooking.serviceType,
                provider: oBooking.provider,
                status: oBooking.status,
                amount: oBooking.amount,
                currency: oBooking.currency,
            }),
            // console.log(oDraftModel)
            oViewModel.editMode = false;
            this._changeFormMode(this, oViewModel.editMode)
        },

        _changeFormMode(controller, bMode){
            controller.byId("passengerInput").setProperty("editable", bMode)    
            controller.byId("serviceTypeInput").setProperty("editable", bMode)    
            controller.byId("statusInput").setProperty("editable", bMode)    
            controller.byId("amountInput").setProperty("editable", bMode)    
            controller.byId("travelNumberInput").setProperty("editable", bMode)    
            controller.byId("travelDestinationInput").setProperty("editable", bMode)    
            controller.byId("travelStatusInput").setProperty("editable", bMode) 
            
            controller.byId("saveButton").setProperty("visible", bMode) 
        },

        onEdit: function () {
            const oViewModel = this.getView().getModel("view")
            oViewModel.editMode = true;
            this._changeFormMode(this, oViewModel.editMode)
        },

        onDelete: function () {
            // Delete functionality will be implemented later.
        }

    });
});
